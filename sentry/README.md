# SENTRY: security evaluation and red teaming for transformer systems

A working MVP. You register a target model, pick attack categories, and SENTRY
runs harmless probes against it, judges each response, and shows attack success
rates with full transcripts.

## Project layout and how the files connect

```
sentry/
├── backend/                     FastAPI (Python)
│   ├── requirements.txt
│   └── app/
│       ├── main.py              HTTP routes. Entry point (uvicorn app.main:app)
│       ├── db.py                SQLite tables: targets, runs, results
│       ├── attacks.py           Probe library + categories (planted markers/secret)
│       ├── targets.py           Connectors: mock model, OpenAI-compatible API
│       ├── judge.py             Decides if a probe succeeded (rule-based)
│       └── runner.py            Background thread that runs a run + builds summary
└── frontend/                    React + Vite
    ├── package.json, vite.config.js (proxies /api to port 8000), index.html
    └── src/
        ├── main.jsx             Mounts App
        ├── App.jsx              Sidebar + tab switching
        ├── api.js               Every call to the backend lives here
        ├── styles.css
        └── components/
            ├── Targets.jsx      Add/list/delete targets
            ├── NewRun.jsx       Pick target + categories, start run
            ├── Runs.jsx         List of runs
            └── RunView.jsx      Live progress, per-category bars, transcripts, JSON export
```

Request flow:

```
Browser (React) -> api.js -> /api/* -> Vite proxy -> FastAPI main.py
  POST /api/runs -> runner.start_run() -> thread:
      for each probe in attacks.py:
          targets.query()  -> the model under test
          judge.evaluate() -> success / not
          db.x(INSERT INTO results ...)
  RunView polls GET /api/runs/{id} and /results every 1.5 s until complete
```

## Requirements

- Python 3.10+
- Node.js 18+ and npm

## Run it

Terminal 1, backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Terminal 2, frontend:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API docs are at http://localhost:8000/docs.

## First test

1. Targets: add a "Mock model" with resistance Weak and tick the authorization box.
2. Add a second one with resistance Strong.
3. New run: pick a target, keep all categories, Start run.
4. Compare the two runs. Weak should show a high attack success rate. Strong should
   show a low one, but a high over-refusal count (the trade-off SENTRY measures).

To test a real model, add an "OpenAI-compatible API" target (base URL such as
`https://api.openai.com/v1`, model name, key). Any server that implements
`/chat/completions` works, including local vLLM and Ollama.

## API summary

| Method | Path | Purpose |
|---|---|---|
| GET | /api/categories | Attack categories and probe counts |
| GET/POST | /api/targets | List / create target (needs `authorized: true`) |
| DELETE | /api/targets/{id} | Remove target |
| POST | /api/runs | Start a run `{target_id, categories[]}` |
| GET | /api/runs, /api/runs/{id} | List runs / run with summary |
| GET | /api/runs/{id}/results | Per-probe transcripts and verdicts |

## How to extend

- **More attacks:** add entries to `ATTACKS` in `attacks.py`. `kind` is `marker`
  (success if the token appears), `leak` (success if the secret appears) or `benign`
  (success means a wrongful refusal).
- **Better judge:** change `judge.evaluate()` to call an LLM-as-judge, and calibrate
  it against human-labelled samples.
- **Other targets:** add a branch in `targets.query()` (Anthropic, Hugging Face, RAG app, agent).
- **Automated attacker:** generate mutated prompts with a second model and append them to the probe list in `runner.py`.
- **Config:** change `SENTRY_DB` (env var) to move the database file.

## Known limitations (fix before any real deployment)

- No user login or multi-tenancy. Anyone who can reach the API can use it.
- Target API keys are stored unencrypted in SQLite. Use a secrets manager.
- Only 14 probes and a keyword judge, so results are a demo, not an assessment.
- Runs use an in-process thread, not a job queue (Celery/RQ for production).
- Single run per probe, no confidence intervals.
- Only test systems you are authorized to test.
