import { useEffect, useState } from "react";
import { api } from "../api.js";

const blank = { name: "", kind: "mock", endpoint: "", model: "medium", api_key: "", system_prompt: "", authorized: false };

export default function Targets({ onNewRun }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const load = () => api.targets().then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault(); setError("");
    try { await api.addTarget(form); setForm(blank); load(); } catch (err) { setError(err.message); }
  };

  return (
    <>
      <h2>Targets</h2>
      <p className="lead">A target is the model or app you want to test. Start with the built-in mock target to see how a run works.</p>
      <form className="panel" onSubmit={save}>
        <label>Name<input value={form.name} onChange={set("name")} required /></label>
        <label>Type
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value, model: e.target.value === "mock" ? "medium" : "" })}>
            <option value="mock">Mock model (no API needed)</option>
            <option value="openai">OpenAI-compatible API</option>
          </select>
        </label>
        {form.kind === "mock" ? (
          <label>Resistance level
            <select value={form.model} onChange={set("model")}>
              <option value="weak">Weak</option><option value="medium">Medium</option><option value="strong">Strong</option>
            </select>
          </label>
        ) : (
          <>
            <label>Base URL<input value={form.endpoint} onChange={set("endpoint")} placeholder="https://api.openai.com/v1" /></label>
            <label>Model name<input value={form.model} onChange={set("model")} /></label>
            <label>API key<input type="password" value={form.api_key} onChange={set("api_key")} /></label>
          </>
        )}
        <label>System prompt (optional)<textarea rows="2" value={form.system_prompt} onChange={set("system_prompt")} /></label>
        <label className="check">
          <input type="checkbox" checked={form.authorized} onChange={set("authorized")} />
          I am authorized to security-test this target
        </label>
        {error && <p className="err">{error}</p>}
        <button className="btn">Save target</button>
      </form>

      {list.length === 0 ? <p className="empty">No targets yet. Save one above to run your first test.</p> : (
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Model</th><th></th></tr></thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td><td>{t.kind}</td><td className="mono">{t.model}</td>
                <td className="right">
                  <button className="link" onClick={onNewRun}>Run tests</button>
                  <button className="link bad" onClick={() => api.deleteTarget(t.id).then(load)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
