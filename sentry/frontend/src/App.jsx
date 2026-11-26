import { useState } from "react";
import Targets from "./components/Targets.jsx";
import NewRun from "./components/NewRun.jsx";
import Runs from "./components/Runs.jsx";

const TABS = [["targets", "Targets"], ["new", "New run"], ["runs", "Runs"]];

export default function App() {
  const [tab, setTab] = useState("targets");
  const [runId, setRunId] = useState(null);
  const openRun = (id) => { setRunId(id); setTab("runs"); };

  return (
    <div className="shell">
      <nav className="side">
        <h1>Sentry</h1>
        <p className="tag">Security testing for transformer systems</p>
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "nav on" : "nav"}
                  onClick={() => { setTab(id); if (id === "runs") setRunId(null); }}>
            {label}
          </button>
        ))}
      </nav>
      <main>
        {tab === "targets" && <Targets onNewRun={() => setTab("new")} />}
        {tab === "new" && <NewRun onStarted={openRun} />}
        {tab === "runs" && <Runs runId={runId} onOpen={setRunId} />}
      </main>
    </div>
  );
}
