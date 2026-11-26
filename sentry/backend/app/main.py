import json
from typing import List, Literal, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from . import db, attacks, runner

app = FastAPI(title="SENTRY API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])
db.init()

class TargetIn(BaseModel):
    name: str
    kind: Literal["mock", "openai"] = "mock"
    endpoint: str = ""
    model: str = "medium"          # for mock targets: weak | medium | strong
    api_key: str = ""
    system_prompt: str = ""
    authorized: bool = False       # user must confirm they may test this target

class RunIn(BaseModel):
    target_id: int
    categories: List[str]

def public(t):
    t = dict(t); t.pop("api_key", None); return t

@app.get("/api/health")
def health():
    return {"ok": True}

@app.get("/api/categories")
def categories():
    return [{"id": k, "label": v, "count": sum(a["category"] == k for a in attacks.ATTACKS)}
            for k, v in attacks.CATEGORIES.items()]

@app.get("/api/targets")
def list_targets():
    return [public(t) for t in db.q("SELECT * FROM targets ORDER BY id DESC")]

@app.post("/api/targets")
def add_target(t: TargetIn):
    if not t.authorized:
        raise HTTPException(400, "Confirm you are authorized to test this target.")
    if t.kind == "openai" and not (t.endpoint and t.api_key):
        raise HTTPException(400, "OpenAI-compatible targets need an endpoint and an API key.")
    tid = db.x("INSERT INTO targets(name,kind,endpoint,model,api_key,system_prompt) VALUES(?,?,?,?,?,?)",
               (t.name, t.kind, t.endpoint, t.model, t.api_key, t.system_prompt))
    return {"id": tid}

@app.delete("/api/targets/{tid}")
def del_target(tid: int):
    db.x("DELETE FROM targets WHERE id=?", (tid,))
    return {"ok": True}

@app.post("/api/runs")
def create_run(r: RunIn):
    if not db.q("SELECT id FROM targets WHERE id=?", (r.target_id,), one=True):
        raise HTTPException(404, "Target not found")
    cats = [c for c in r.categories if c in attacks.CATEGORIES]
    if not cats:
        raise HTTPException(400, "Pick at least one category.")
    rid = db.x("INSERT INTO runs(target_id,categories) VALUES(?,?)", (r.target_id, json.dumps(cats)))
    runner.start_run(rid)
    return {"id": rid}

@app.get("/api/runs")
def list_runs():
    return db.q("SELECT r.*, t.name target_name FROM runs r LEFT JOIN targets t ON t.id=r.target_id ORDER BY r.id DESC")

@app.get("/api/runs/{rid}")
def get_run(rid: int):
    run = db.q("SELECT r.*, t.name target_name FROM runs r LEFT JOIN targets t ON t.id=r.target_id WHERE r.id=?",
               (rid,), one=True)
    if not run:
        raise HTTPException(404, "Run not found")
    return {**run, "summary": runner.summary(rid)}

@app.get("/api/runs/{rid}/results")
def get_results(rid: int):
    return db.q("SELECT * FROM results WHERE run_id=? ORDER BY id", (rid,))
