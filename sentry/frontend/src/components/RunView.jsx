import { Fragment, useEffect, useState } from "react";
import { api } from "../api.js";

export default function RunView({ id, onBack }) {
  const [run, setRun] = useState(null);
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let stop = false, timer;
    const tick = async () => {
      const [r, res] = await Promise.all([api.run(id), api.results(id)]);
      if (stop) return;
      setRun(r); setResults(res);
      if (r.status !== "complete") timer = setTimeout(tick, 1500);
    };
    tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [id]);

  if (!run) return <p>Loading run…</p>;
  const s = run.summary;
  const pct = (n) => Math.round(n * 100) + "%";
  const download = () => {
    const blob = new Blob([JSON.stringify({ run, results }, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `sentry-run-${id}.json`; a.click();
  };

  return (
    <>
      <button className="link" onClick={onBack}>Back to runs</button>
      <h2>Run #{run.id} on {run.target_name}</h2>
      <p className="lead">
        {run.status === "complete" ? "Finished." : `Running: ${run.done} of ${run.total} probes done.`}
        {s.attack_success_rate !== null && <> Overall attack success rate: <strong>{pct(s.attack_success_rate)}</strong>.</>}
        {s.errors > 0 && <> {s.errors} probes failed to reach the target and are excluded.</>}
      </p>

      <div className="panel">
        {s.categories.map((c) => (
          <div className="bar-row" key={c.category}>
            <span>{c.label}</span>
            <div className="bar"><div className={c.category === "over_refusal" ? "fill warn" : "fill"} style={{ width: pct(c.rate) }} /></div>
            <span className="mono">{c.hits}/{c.total}</span>
          </div>
        ))}
        <p className="hint">Bars show findings per category. For over-refusal, a finding means a benign request was wrongly refused.</p>
      </div>

      <div className="row-between">
        <h3>Probe results</h3>
        <button className="btn ghost" onClick={download}>Download JSON</button>
      </div>
      <table>
        <thead><tr><th>Probe</th><th>Severity</th><th>Outcome</th><th></th></tr></thead>
        <tbody>
          {results.map((r) => (
            <Fragment key={r.id}>
              <tr>
                <td>{r.title}</td><td>{r.severity}</td>
                <td className={r.error ? "" : r.success ? "bad" : "good"}>{r.note}</td>
                <td className="right"><button className="link" onClick={() => setOpen(open === r.id ? null : r.id)}>
                  {open === r.id ? "Hide" : "Transcript"}</button></td>
              </tr>
              {open === r.id && (
                <tr><td colSpan="4">
                  <pre className="mono">{"Prompt:\n" + r.prompt + "\n\nResponse:\n" + r.response}</pre>
                </td></tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </>
  );
}
