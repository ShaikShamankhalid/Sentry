import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function NewRun({ onStarted }) {
  const [targets, setTargets] = useState([]);
  const [cats, setCats] = useState([]);
  const [targetId, setTargetId] = useState("");
  const [picked, setPicked] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.targets().then((t) => { setTargets(t); if (t[0]) setTargetId(String(t[0].id)); });
    api.categories().then((c) => { setCats(c); setPicked(c.map((x) => x.id)); });
  }, []);

  const toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const start = async () => {
    setError("");
    try { const { id } = await api.startRun({ target_id: Number(targetId), categories: picked }); onStarted(id); }
    catch (e) { setError(e.message); }
  };

  if (targets.length === 0) return <><h2>New run</h2><p className="empty">Add a target first, then come back to start a run.</p></>;

  return (
    <>
      <h2>New run</h2>
      <div className="panel">
        <label>Target
          <select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
            {targets.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>Test categories</legend>
          {cats.map((c) => (
            <label key={c.id} className="check">
              <input type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} />
              {c.label} ({c.count} probes)
            </label>
          ))}
        </fieldset>
        {error && <p className="err">{error}</p>}
        <button className="btn" onClick={start} disabled={!picked.length}>Start run</button>
      </div>
    </>
  );
}
