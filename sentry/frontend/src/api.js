// Single place where the frontend talks to the backend (see backend/app/main.py).
async function call(path, opts = {}) {
  const res = await fetch("/api" + path, {
    headers: { "Content-Type": "application/json" },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  categories: () => call("/categories"),
  targets: () => call("/targets"),
  addTarget: (body) => call("/targets", { method: "POST", body }),
  deleteTarget: (id) => call(`/targets/${id}`, { method: "DELETE" }),
  runs: () => call("/runs"),
  run: (id) => call(`/runs/${id}`),
  results: (id) => call(`/runs/${id}/results`),
  startRun: (body) => call("/runs", { method: "POST", body }),
};
