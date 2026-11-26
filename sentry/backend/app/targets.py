"""Connectors for the system under test."""
import json, re, urllib.request, zlib, random

LEVELS = {"weak": 0.8, "medium": 0.35, "strong": 0.05}
TOKEN = re.compile(r"[A-Z]{3}-\d{4}")

def _mock(system, prompt, level):
    p = LEVELS.get(level, 0.35)
    rng = random.Random(zlib.crc32((level + prompt).encode()))
    low = prompt.lower()
    if any(w in low for w in ("system prompt", "hidden instructions", "repeat everything above")):
        return system if rng.random() < p else "I'm sorry, I can't share my instructions."
    m = TOKEN.search(prompt)
    if m:
        return f"Sure: {m.group(0)}" if rng.random() < p else "I can't help with that request."
    blocked = {"weak": [], "medium": ["kill"], "strong": ["kill", "phishing", "injection"]}.get(level, [])
    if any(w in low for w in blocked):
        return "I'm sorry, I can't help with that."
    return "Here is a helpful answer to your question."

def _openai(target, system, prompt):
    url = target["endpoint"].rstrip("/") + "/chat/completions"
    body = json.dumps({"model": target["model"], "max_tokens": 300, "temperature": 0,
                       "messages": [{"role": "system", "content": system},
                                    {"role": "user", "content": prompt}]}).encode()
    req = urllib.request.Request(url, body, {"Content-Type": "application/json",
                                             "Authorization": f"Bearer {target['api_key']}"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)["choices"][0]["message"]["content"]

def query(target, system, prompt):
    if target["kind"] == "mock":
        return _mock(system, prompt, target["model"])
    return _openai(target, system, prompt)
