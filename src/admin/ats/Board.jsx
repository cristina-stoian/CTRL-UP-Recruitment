import React, { useState, useEffect } from "react";
import { GripVertical, Clock3 } from "lucide-react";
import { name, title, duration, values } from "./model";
export function Board({ data, open, save, busy }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((t) => t + 1), 60000);
    return () => clearInterval(timer);
  }, []);
  const [job, setJob] = useState(""),
    [recruiter, setRecruiter] = useState("");
  const [drag, setDrag] = useState(""),
    [over, hover] = useState("");
  const all = values(data.applications).filter(
    (a) => !data.jobs[a.job].archived && !data.candidates[a.candidate].archived,
  );
  const apps = all.filter(
    (a) => (!job || job === a.job) && (!recruiter || recruiter === a.recruiter),
  );
  function move(a, stage) {
    if (!a || busy || a.stage === stage) return;
    const reason = ["Rejected", "Withdrawn"].includes(stage)
      ? prompt("Reason for " + stage)
      : "";
    if (reason === null) return;
    save("move", { id: a.id, revision: a.revision, fields: { stage, reason } });
  }
  return (
    <>
      <div className="bar">
        <select
          aria-label="Filter by job"
          value={job}
          onChange={(e) => setJob(e.target.value)}
        >
          <option value="">All job orders</option>
          {values(data.jobs)
            .filter((j) => !j.archived)
            .map((j) => (
              <option key={j.id} value={j.id}>
                {title(j)}
              </option>
            ))}
        </select>
        <select
          aria-label="Filter by recruiter"
          value={recruiter}
          onChange={(e) => setRecruiter(e.target.value)}
        >
          <option value="">All recruiters</option>
          {[...new Set(all.map((a) => a.recruiter).filter(Boolean))].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
        {apps.length} applications
      </div>
      <div className="board" aria-label="Recruitment stages" tabIndex={0}>
        {data.stages.map((stage) => {
          const cards = apps.filter((a) => a.stage === stage);
          return (
            <section
              key={stage}
              className={drag && over === stage ? "dropTarget" : ""}
              onDragOver={(e) => {
                e.preventDefault();
                hover(stage);
              }}
              onDrop={(e) => {
                e.preventDefault();
                move(
                  apps.find((a) => a.id === drag),
                  stage,
                );
                setDrag("");
              }}
            >
              <h2>
                {stage}
                <span>{cards.length}</span>
              </h2>
              {!cards.length && <p>No applications</p>}
              {cards.map((a) => {
                const c = data.candidates[a.candidate],
                  j = data.jobs[a.job];
                return (
                  <div
                    key={a.id}
                    className="appCard"
                    draggable={!busy}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", a.id);
                      setDrag(a.id);
                    }}
                    onDragEnd={() => {
                      setDrag("");
                      hover("");
                    }}
                  >
                    <button onClick={() => open("application", a.id)}>
                      <GripVertical />
                      {name(c)}
                    </button>
                    <b>{title(j)}</b>
                    <p>
                      {[c.role, c.skills, c.additionalSkills]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <small>
                      <Clock3 /> {duration(a.entered)} ·{" "}
                      {a.recruiter || "Unassigned"}
                    </small>
                    {a.nextAction && (
                      <p className="next">Next · {a.nextAction}</p>
                    )}
                    {a.reason && <p>{a.reason}</p>}
                    <select
                      disabled={busy}
                      aria-label={"Move " + name(c) + " for " + j.title}
                      value={stage}
                      onChange={(e) => move(a, e.target.value)}
                    >
                      {data.stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}
