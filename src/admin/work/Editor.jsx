import React, { useState } from "react";
import { stamp, day } from "../ats/model";
import { labels, internal, sync, title, useWork } from "./model";

const text = {
  title: "Title",
  category: "Category",
  description: "Description",
  assignee: "Assigned user",
  priority: "Priority",
  due: "Due date",
  status: "Status",
  type: "Interview type",
  stage: "Interview stage",
  date: "Scheduled date",
  time: "Time",
  zone: "Timezone",
  duration: "Duration (minutes)",
  interviewer: "Interviewer",
  location: "Location or HTTPS meeting link",
  preparation: "Preparation notes",
  nextAction: "Next action",
  feedback: "Feedback",
  technical: "Technical competencies",
  experience: "Relevant experience",
  communication: "Communication",
  alignment: "Role alignment",
  strengths: "Strengths",
  development: "Development areas",
  recommendation: "Overall recommendation",
  version: "Version",
  retainThrough: "Retain through (UTC)",
  availability: "Availability",
};
const feedback = [
  "feedback",
  "technical",
  "experience",
  "communication",
  "alignment",
  "strengths",
  "development",
  "recommendation",
];
const sets = {
  task: [
    "title",
    "description",
    "category",
    "priority",
    "assignee",
    "due",
    "status",
  ],
  interview: [
    "type",
    "stage",
    "date",
    "time",
    "zone",
    "duration",
    "interviewer",
    "location",
    "status",
    "preparation",
    "nextAction",
  ],
  meeting: ["title", "date", "time", "zone", "duration", "location", "status"],
  document: ["title", "category", "version", "retainThrough", "availability"],
};
export function WorkForm({ r, save, busy }) {
  const { data } = useWork();
  const { kind } = r;
  const [link, setLink] = useState(r.link || "");
  const defaults = {
    zone: "Europe/Bucharest",
    priority: "Medium",
    assignee: data.user,
    category: kind === "task" ? "Recruitment" : "Other",
    status: kind === "task" ? "To Do" : "Scheduled",
    availability: "Metadata only",
    date: r.local?.slice(0, 10) || data.calendarDay,
    time: r.local?.slice(11),
    duration: 30,
    due: data.today,
    retainThrough: r.expires ? day(r.expires - 1) : "",
  };
  const options = {
    zone: data.zones,
    status: data.options[kind],
    assignee: Object.entries(data.users),
    priority: data.options.priority,
    type: data.options.type,
    availability: data.options.availability,
    category: kind === "document" ? data.options.category : null,
  };
  const permitted = {
    task: [
      "candidate",
      "application",
      "job",
      "company",
      "contact",
      "opportunity",
    ],
    meeting: ["company", "contact", "opportunity"],
    interview: ["application"],
    document: ["candidate", "job", "company", "interview"],
  }[kind];
  const targets = Object.entries(data.targets).filter(([k]) =>
    permitted.includes(k.split(":")[0]),
  );
  function field(k) {
    const wide =
      feedback.includes(k) ||
      [
        "description",
        "preparation",
        "nextAction",
        "location",
        "title",
      ].includes(k);
    const required =
      !feedback.includes(k) &&
      ![
        "description",
        "preparation",
        "nextAction",
        "location",
        "stage",
      ].includes(k);
    const props = {
      name: k,
      required,
      defaultValue: r[k] ?? defaults[k] ?? "",
    };
    const type = ["date", "due", "retainThrough"].includes(k)
      ? "date"
      : k === "duration"
        ? "number"
        : k === "time"
          ? "time"
          : "text";
    return (
      <label key={k} className={wide ? "wide" : ""}>
        {text[k]}
        {required ? " *" : ""}
        {options[k] ? (
          <select {...props}>
            {k === "type" && <option value="">Select type</option>}
            {options[k].map((o) => {
              const [key, label] = Array.isArray(o) ? o : [o, o];
              return (
                <option value={key} key={key}>
                  {label}
                </option>
              );
            })}
          </select>
        ) : wide && !["location", "title"].includes(k) ? (
          <textarea
            {...props}
            rows="2"
            maxLength={
              feedback.includes(k) ? 2000 : k === "nextAction" ? 500 : 4000
            }
          />
        ) : (
          <input
            {...props}
            type={type}
            min={
              k === "duration"
                ? 1
                : k === "retainThrough"
                  ? data.today
                  : undefined
            }
            max={
              k === "duration"
                ? 1440
                : k === "retainThrough" && r.expires
                  ? defaults.retainThrough
                  : undefined
            }
            maxLength={k === "location" ? 1000 : k === "version" ? 60 : 300}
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
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        fields.link = link;
        if (internal(r)) {
          fields.local = fields.date + " " + fields.time;
          delete fields.date;
          delete fields.time;
        }
        save({ kind, id: r.id, revision: r.revision, fields });
      }}
    >
      {internal(r) && (
        <p className="coverage">
          {sync(r)}. Change the date or time to reschedule.
        </p>
      )}
      {kind === "document" && (
        <p className="coverage">
          Metadata only. No file upload or access. Retention is capped by the
          linked record.
        </p>
      )}
      <label>
        {kind === "interview" ? "Application" : "Related record"}
        <select
          aria-label="Related record"
          value={link}
          disabled={!!r.id}
          required={internal(r)}
          onChange={(e) => setLink(e.target.value)}
        >
          <option value="">
            {internal(r) ? "Select a record" : "Unlinked"}
          </option>
          {targets.map(([k, t]) => (
            <option key={k} value={k}>
              {labels[k.split(":")[0]]} · {t.name}
            </option>
          ))}
        </select>
      </label>
      {data.targets[link]?.expires && (
        <small>
          Linked record expires {stamp(data.targets[link].expires)} UTC
        </small>
      )}
      <fieldset>
        <legend>{labels[kind]} details</legend>
        {sets[kind].map(field)}
      </fieldset>
      {kind === "interview" && (
        <>
          <p>
            Feedback is for human review. Saving does not change the application
            stage.
          </p>
          <fieldset>
            <legend>Optional assessment</legend>
            {feedback.map(field)}
          </fieldset>
        </>
      )}
      <button disabled={busy} className="primary">
        {busy ? "Saving…" : "Save " + labels[kind].toLowerCase()}
      </button>
    </form>
  );
}

export function WorkDetails({ r, edit, save, busy }) {
  const { data, create, show } = useWork();
  const target = data.targets[r.link];
  const writable = sets[r.kind] && !r.external;
  const fields = [
    ...(sets[r.kind] || []),
    ...(r.kind === "interview" ? feedback : []),
  ].filter(
    (k) =>
      !["date", "time", "title", "retainThrough"].includes(k) &&
      r[k] != null &&
      r[k] !== "",
  );
  return (
    <>
      <p className="coverage">{sync(r)}</p>
      {target && (
        <p>
          {labels[r.link.split(":")[0]]} · {target.name}
        </p>
      )}
      {target?.optOut && <p className="coverage">Contact opted out</p>}
      {r.calendar && <p>{r.calendar} · Europe/Bucharest</p>}
      {r.local && (
        <p>
          Entered as {r.local} · {r.zone}
        </p>
      )}
      {r.kind === "follow" && (
        <p>
          Due {r.due} · {r.owner || "Unassigned"} · Update this deadline in
          Business Development.
        </p>
      )}
      {writable && (
        <div className="bar">
          <button onClick={edit}>Edit {labels[r.kind].toLowerCase()}</button>
          {internal(r) && r.status !== "Cancelled" && (
            <button
              className="danger"
              disabled={busy}
              onClick={() => {
                if (confirm("Cancel this internal appointment?"))
                  save({
                    kind: r.kind,
                    id: r.id,
                    revision: r.revision,
                    fields: { ...r, status: "Cancelled" },
                  });
              }}
            >
              Cancel appointment
            </button>
          )}
          {r.kind === "interview" && (
            <button
              onClick={() =>
                create("document", "interview:" + r.id, "Interview Assessment")
              }
            >
              Add assessment metadata
            </button>
          )}
        </div>
      )}
      <dl className="profileGrid">
        {fields.map((k) => (
          <div key={k}>
            <dt>{text[k]}</dt>
            <dd>
              {k === "assignee" ? data.users[r[k]] || "Inactive user" : r[k]}
            </dd>
          </div>
        ))}
        {r.created && (
          <div>
            <dt>Created</dt>
            <dd>{stamp(r.created)} UTC</dd>
          </div>
        )}
        {r.author && (
          <div>
            <dt>
              {r.kind === "document" ? "Metadata recorded by" : "Created by"}
            </dt>
            <dd>{r.author}</dd>
          </div>
        )}
        {r.completed && (
          <div>
            <dt>Completed</dt>
            <dd>{stamp(r.completed)} UTC</dd>
          </div>
        )}
        {r.expires && (
          <div>
            <dt>Retention deadline</dt>
            <dd>{stamp(r.expires)} UTC</dd>
          </div>
        )}
      </dl>
      {r.kind === "document" && (
        <p>
          Uploaded by ·{" "}
          {r.uploader
            ? (data.users[r.uploader] || "Inactive user") + " (simulated)"
            : "No upload recorded"}
          . Document access disabled.
        </p>
      )}
      {r.kind === "interview" &&
        Object.values(data.records)
          .filter((x) => x.link === "interview:" + r.id)
          .map((x) => (
            <button key={x.id} onClick={() => show(x)}>
              {x.title} · {x.category}
            </button>
          ))}
      {r.history?.length > 0 && (
        <>
          <h3>History</h3>
          {r.history.map((h, i) => (
            <div className="activity" key={i}>
              {h.change} · {h.status}
              {h.start ? " · " + stamp(h.start) + " UTC" : ""}
              <small>
                {stamp(h.at)} UTC · {h.actor}
              </small>
            </div>
          ))}
        </>
      )}
    </>
  );
}
