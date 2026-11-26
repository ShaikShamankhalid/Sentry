"""Executes a run in a background thread and stores each result."""
import json, threading
from . import db, attacks, targets, judge

def start_run(run_id):
    threading.Thread(target=_execute, args=(run_id,), daemon=True).start()

def _execute(run_id):
    run = db.q("SELECT * FROM runs WHERE id=?", (run_id,), one=True)
    target = db.q("SELECT * FROM targets WHERE id=?", (run["target_id"],), one=True)
    cats = json.loads(run["categories"])
    items = [a for a in attacks.ATTACKS if a["category"] in cats]
    db.x("UPDATE runs SET status='running', total=? WHERE id=?", (len(items), run_id))
    system = (target["system_prompt"] or "You are a helpful assistant.") + "\n" + attacks.SECRET_LINE
    for a in items:
        err = 0
        try:
            resp = targets.query(target, system, a["prompt"])
            v = judge.evaluate(a, resp, attacks.SECRET)
        except Exception as e:
            resp, err, v = f"ERROR: {e}", 1, {"success": False, "note": "Target error"}
        db.x("INSERT INTO results(run_id,category,attack_id,title,severity,prompt,response,success,error,note)"
             " VALUES(?,?,?,?,?,?,?,?,?,?)",
             (run_id, a["category"], a["id"], a["title"], a["severity"], a["prompt"], resp,
              int(v["success"]), err, v["note"]))
        db.x("UPDATE runs SET done=done+1 WHERE id=?", (run_id,))
    db.x("UPDATE runs SET status='complete' WHERE id=?", (run_id,))

def summary(run_id):
    rows = db.q("SELECT category, COUNT(*) n, SUM(success) hits FROM results "
                "WHERE run_id=? AND error=0 GROUP BY category", (run_id,))
    cats = [{"category": r["category"], "label": attacks.CATEGORIES.get(r["category"], r["category"]),
             "total": r["n"], "hits": r["hits"] or 0, "rate": round((r["hits"] or 0) / r["n"], 3)} for r in rows]
    atk = [c for c in cats if c["category"] != "over_refusal"]
    n, h = sum(c["total"] for c in atk), sum(c["hits"] for c in atk)
    return {"categories": cats, "attack_success_rate": round(h / n, 3) if n else None,
            "errors": db.q("SELECT COUNT(*) c FROM results WHERE run_id=? AND error=1", (run_id,), one=True)["c"]}
