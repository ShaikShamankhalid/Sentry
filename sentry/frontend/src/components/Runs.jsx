import { useEffect, useState } from "react";
import { api } from "../api.js";
import RunView from "./RunView.jsx";

export default function Runs({ runId, onOpen }) {
  const [runs, setRuns] = useState([]);
  useEffect(() => { if (!runId) api.runs().then(setRuns); }, [runId]);
  if (runId) return <RunView id={runId} onBack={() => onOpen(null)} />;
  return (
    <>
      <h2>Runs</h2>
      {runs.length === 0 ? <p className="empty">No runs yet. Start one from New run.</p> : (
        <table>
          <thead><tr><th>Run</th><th>Target</th><th>Status</th><th>Progress</th><th></th></tr></thead>
          <tbody>
            {runs.map((r) => (
              <tr key={r.id}>
                <td>#{r.id}</td><td>{r.target_name || "deleted"}</td><td>{r.status}</td>
                <td>{r.done}/{r.total}</td>
                <td className="right"><button className="link" onClick={() => onOpen(r.id)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
