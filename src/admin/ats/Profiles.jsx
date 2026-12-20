import { RelatedWork } from "../work/Workspace";
import React, { useState } from "react";
import { Pencil, Archive, ArrowRight } from "lucide-react";
import {
  labels,
  groups,
  kinds,
  values,
  name,
  title,
  stamp,
  today,
} from "./model";
export function Editor({
  kind,
  record: r,
  data,
  save,
  busy,
  lockCompany = false,
}) {
  const [stage, setStage] = useState(r.stage || "New");
  const hasCandidate = values(data.candidates).some((c) => !c.archived);
  const hasJob = values(data.jobs).some(
    (j) => !j.archived && j.status === "Open",
  );
  if (kind === "application" && !r.id && (!hasCandidate || !hasJob))
    return (
      <p>
        To start an application, add an active candidate and an open job order.
      </p>
    );
  function field(k) {
    const lockedSource =
      r.sources?.length && ["source", "basisRecord"].includes(k);
    const required =
      (kind === "job" && ["title", "company", "status"].includes(k)) ||
      [
        "candidate",
        "job",
        "applied",
        "stage",
        "retainThrough",
        "basisRecord",
        "reason",
      ].includes(k);
    const type = ["applied", "opened", "target", "retainThrough"].includes(k)
      ? "date"
      : ["years", "minimum", "maximum", "openings"].includes(k)
        ? "number"
        : k === "email"
          ? "email"
          : ["linkedin", "portfolio"].includes(k)
            ? "url"
            : "text";
    const options = {
      status: data.statuses,
      priority: ["Low", "Normal", "High", "Urgent"],
      stage: data.stages,
      candidate: values(data.candidates)
        .filter((c) => !c.archived)
        .map((c) => [c.id, name(c) + " · " + (c.email || c.id.slice(0, 8))]),
      job: values(data.jobs)
        .filter((j) => !j.archived && (j.status === "Open" || j.id === r.job))
        .map((j) => [j.id, title(j)]),
    }[k];
    const wide = [
      "note",
      "description",
      "skills",
      "additionalSkills",
      "reason",
      "nextAction",
    ].includes(k);
    const props = {
      name: k,
      required,
      defaultValue:
        (k === "reason" && stage !== r.stage ? "" : r[k]) ??
        ({ stage: "New", status: "Draft", applied: today() }[k] || ""),
    };
    if (k === "reason" && !["Rejected", "Withdrawn"].includes(stage))
      return null;
    return (
      <label key={k === "reason" ? stage : k} className={wide ? "wide" : ""}>
        {kind === "job" && k === "skills" ? "Required skills" : labels[k]}
        {required ? " *" : ""}
        {options ? (
          <select
            {...props}
            disabled={!!r.id && ["candidate", "job"].includes(k)}
            onChange={
              k === "stage" ? (e) => setStage(e.target.value) : undefined
            }
          >
            {!["stage", "status"].includes(k) && (
              <option value="">Choose…</option>
            )}
            {options.map((opt) => {
              const [key, label] = Array.isArray(opt) ? opt : [opt, opt];
              return (
                <option value={key} key={key}>
                  {label}
                </option>
              );
            })}
          </select>
        ) : wide ? (
          <textarea
            {...props}
            rows={k === "description" ? 6 : 2}
            readOnly={k === "reason" && stage === r.stage}
            maxLength={
              { description: 10000, note: 4000, reason: 1000, nextAction: 500 }[
                k
              ] || 2000
            }
          />
        ) : (
          <input
            {...props}
            readOnly={!!lockedSource || (lockCompany && k === "company")}
            type={type}
            min={
              type === "number"
                ? k === "openings"
                  ? 1
                  : 0
                : k === "retainThrough"
                  ? today()
                  : undefined
            }
            max={
              k === "retainThrough"
                ? r.retainThrough
                : k === "applied"
                  ? today()
                  : k === "years"
                    ? 100
                    : undefined
            }
            step={type === "number" && k !== "openings" ? "any" : undefined}
            list={k === "work" ? "workModes" : undefined}
          />
        )}
      </label>
    );
  }
  return (
    <form
      className="atsForm"
      onSubmit={(e) => {
        e.preventDefault();
        save(kind, {
          id: r.id,
          revision: r.revision,
          fields: Object.fromEntries(new FormData(e.currentTarget)),
        });
      }}
    >
      <datalist id="workModes">
        {["Remote", "Hybrid", "On-site"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </datalist>
      {Object.entries(groups[kind]).map(([heading, keys]) => (
        <fieldset key={heading}>
          <legend>{heading}</legend>
          {keys.split(" ").map(field)}
        </fieldset>
      ))}
      {field("note")}
      <button disabled={busy} className="primary">
        {busy ? "Saving…" : "Save " + kinds[kind]}
      </button>
    </form>
  );
}

export function Details({ kind, detail, data, open, edit, save, busy }) {
  const r = detail.record;
  const person = data.candidates[r.candidate],
    job = data.jobs[r.job];
  const locked = r.archived || person?.archived || job?.archived;
  const related = values(data.applications).filter((a) => a[kind] === r.id);
  function action(op) {
    if (
      confirm(
        op === "erase"
          ? "Permanently erase this ATS profile, applications, history and notes? Original submissions are separate."
          : "Archive this " +
              kinds[kind] +
              " and remove its applications from the active board?",
      )
    )
      save(op, { kind, id: r.id, revision: r.revision, confirmed: true });
  }
  return (
    <>
      <small>{r.id}</small>
      {!locked && <RelatedWork kind={kind} id={r.id} />}
      <div className="bar">
        {locked ? (
          <span>Archived</span>
        ) : (
          <>
            <button onClick={() => edit(kind, r)}>
              <Pencil />
              Edit
            </button>
            {kind !== "application" && (
              <>
                <button disabled={busy} onClick={() => action("archive")}>
                  <Archive />
                  Archive
                </button>
                {(kind === "candidate" || r.status === "Open") && (
                  <button
                    onClick={() =>
                      edit("application", {
                        [kind]: r.id,
                        recruiter: r.recruiter || "",
                      })
                    }
                  >
                    New application
                  </button>
                )}
              </>
            )}
          </>
        )}
        {kind === "candidate" && (
          <button
            className="danger"
            disabled={busy}
            onClick={() => action("erase")}
          >
            Erase profile
          </button>
        )}
      </div>
      {kind === "candidate" && (
        <>
          <p>CV · {r.cv ? "Available privately" : "No verified document"}</p>
          <p>Expires · {stamp(r.expires)} UTC</p>
          {r.sources.map((s) => (
            <p key={s.ref}>
              {s.type} · {s.ref} · consent {s.version} · until{" "}
              {stamp(s.expires)} UTC
            </p>
          ))}
        </>
      )}
      {kind === "application" && (
        <>
          <button onClick={() => open("candidate", person.id)}>
            {name(person)}
            <ArrowRight />
          </button>
          <button onClick={() => open("job", job.id)}>
            {title(job)}
            <ArrowRight />
          </button>
          <p>Last activity · {stamp(r.updated)} UTC</p>
        </>
      )}
      {Object.entries(groups[kind]).map(([group, keys]) => (
        <div key={group}>
          <h3>{group}</h3>
          <dl className="profileGrid">
            {keys
              .split(" ")
              .filter(
                (k) =>
                  !["candidate", "job"].includes(k) &&
                  r[k] !== undefined &&
                  r[k] !== "",
              )
              .map((k) => (
                <div key={k}>
                  <dt>
                    {kind === "job" && k === "skills"
                      ? "Required skills"
                      : labels[k]}
                  </dt>
                  <dd>{r[k]}</dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
      {kind !== "application" && (
        <>
          <h3>Linked applications</h3>
          {!related.length && "No applications."}
          {related.map((a) => (
            <button key={a.id} onClick={() => open("application", a.id)}>
              {kind === "candidate"
                ? title(data.jobs[a.job])
                : name(data.candidates[a.candidate])}{" "}
              · {a.stage}
            </button>
          ))}
        </>
      )}
      <h3>Internal notes</h3>
      {!detail.notes.length && "No notes."}
      {detail.notes.map((n, i) => (
        <div className="activity" key={i}>
          {n.body}
          <small>
            {stamp(n.at)} UTC · {n.actor}
          </small>
        </div>
      ))}
      <h3>{kind === "application" ? "Stage history" : "Activity"}</h3>
      {[...detail.history, ...detail.timeline]
        .sort((a, b) => b.at - a.at)
        .map((v, i) => (
          <div className="activity" key={i}>
            {v.stage || v.event}
            {v.reason && " · " + v.reason}
            <small>
              {stamp(v.at)} UTC {v.actor}
            </small>
          </div>
        ))}
    </>
  );
}
