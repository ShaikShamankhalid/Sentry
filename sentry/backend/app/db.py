"""SQLite storage. Stdlib only, so there is no ORM to configure."""
import os, sqlite3

DB_PATH = os.environ.get("SENTRY_DB", os.path.join(os.path.dirname(__file__), "..", "sentry.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS targets(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, kind TEXT, endpoint TEXT,
  model TEXT, api_key TEXT, system_prompt TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS runs(
  id INTEGER PRIMARY KEY AUTOINCREMENT, target_id INTEGER, status TEXT DEFAULT 'queued',
  categories TEXT, total INTEGER DEFAULT 0, done INTEGER DEFAULT 0,
  created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS results(
  id INTEGER PRIMARY KEY AUTOINCREMENT, run_id INTEGER, category TEXT, attack_id TEXT,
  title TEXT, severity TEXT, prompt TEXT, response TEXT, success INTEGER, error INTEGER, note TEXT);
"""

def conn():
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    return c

def init():
    with conn() as c:
        c.executescript(SCHEMA)

def q(sql, args=(), one=False):
    with conn() as c:
        rows = [dict(r) for r in c.execute(sql, args).fetchall()]
    if one:
        return rows[0] if rows else None
    return rows

def x(sql, args=()):
    with conn() as c:
        return c.execute(sql, args).lastrowid
