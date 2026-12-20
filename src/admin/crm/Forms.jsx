import { RelatedWork } from "../work/Workspace";
import React, { useState } from "react";
import { day, today, stamp } from "../ats/model";
import {
  groups,
  labels,
  closed,
  rows,
  available,
  companyName,
  optedOut as opted,
} from "./model";

export function Form({ kind, record: r = {}, data, submit, busy }) {
  const [company, setCompany] = useState(r.company || "");
  const [stage, setStage] = useState(r.stage || "New Lead");
  const [optOut, setOptOut] = useState(r.optOut || false);
  const [contact, setContact] = useState(r.contact || "");
  const companies = rows(data.company).filter((c) => !c.archived);
  if (["contact", "opportunity"].includes(kind) && !companies.length)
    return <p>Create an active company first.</p>;
  const options = {
    ...data.options,
    company: companies.map((c) => [
      c.id,
      c.name + " · " + (c.city || c.website || c.id.slice(0, 6)),
    ]),
    contact: rows(data.contact)
      .filter((c) => c.company === company)
      .map((c) => [c.id, c.name + (c.optOut ? " · Opted out" : "")]),
  };
  function field(k) {
    const required =
      [
        "company",
        "name",
        "relationship",
        "purpose",
        "role",
        "retainThrough",
        "service",
        "stage",
        "reason",
        "body",
        "activity",
      ].includes(k) ||
      (kind === "contact" && k === "source");
    const wide = [
      "body",
      "note",
      "service",
      "purpose",
      "preferences",
      "needs",
      "specialties",
      "reason",
      "nextAction",
    ].includes(k);
    const type = ["follow", "closing", "last", "retainThrough"].includes(k)
      ? "date"
      : ["estimate", "probability", "positions"].includes(k)
        ? "number"
        : ["website", "linkedin"].includes(k)
          ? "url"
          : k === "email"
            ? "email"
            : "text";
    const initial = {
      relationship: "Prospect",
      stage: "New Lead",
      retainThrough: r.expires ? day(r.expires - 1) : "",
    };
    const props = { name: k, required, defaultValue: r[k] ?? initial[k] ?? "" };
    if (k === "reason" && !closed(stage)) return null;
    if (k === "primary" || k === "optOut")
      return (
        <label key={k} className="check">
          <input
            type="checkbox"
            name={k}
            defaultChecked={k === "primary" ? !!r.is_primary : r.optOut}
            onChange={
              k === "optOut" ? (e) => setOptOut(e.target.checked) : undefined
            }
          />
          {labels[k]}
        </label>
      );
    if (k === "follow" && (optOut || data.contact[contact]?.optOut))
      return (
        <p key={k} className="coverage">
          Follow-ups suppressed for this opted-out contact.
        </p>
      );
    return (
      <label key={k === "reason" ? stage : k} className={wide ? "wide" : ""}>
        {labels[k]}
        {required ? " *" : ""}
        {options[k] ? (
          <select
            {...props}
            disabled={k === "company" && !!r.id}
            onChange={(e) => {
              if (k === "company") {
                setCompany(e.target.value);
                setContact("");
              }
              if (k === "stage") setStage(e.target.value);
              if (k === "contact") setContact(e.target.value);
            }}
            key={k === "contact" ? company : k}
          >
            {!["relationship", "stage"].includes(k) && (
              <option value="">Choose…</option>
            )}
            {options[k].map((o) => {
              const [key, label] = Array.isArray(o) ? o : [o, o];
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
            defaultValue={
              k === "reason" && stage !== r.stage ? "" : props.defaultValue
            }
            readOnly={k === "reason" && stage === r.stage}
            rows="3"
            maxLength={["note", "body"].includes(k) ? 4000 : 2000}
          />
        ) : (
          <input
            {...props}
            type={type}
            maxLength={k === "currency" ? 3 : 500}
            min={
              k === "retainThrough"
                ? today()
                : type === "number"
                  ? k === "positions"
                    ? 1
                    : 0
                  : undefined
            }
            max={
              k === "probability"
                ? 100
                : k === "last"
                  ? today()
                  : k === "retainThrough"
                    ? initial[k]
                    : undefined
            }
            step={type === "number" && k !== "positions" ? "0.01" : undefined}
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
        if (kind === "contact") {
          fields.primary = !!fields.primary;
          fields.optOut = !!fields.optOut;
        }
        const decision =
          kind === "opportunity" && closed(stage) && stage !== r.stage;
        const prompt = decision
          ? "Confirm " + stage + " with the recorded reason?"
          : kind === "opportunity" && !r.id
            ? "Create this commercial opportunity?"
            : r.optOut && !optOut
              ? "Confirm renewed permission to contact this person?"
              : "";
        if (prompt && !confirm(prompt)) return;
        submit(fields, !!prompt);
      }}
    >
      {Object.entries(groups[kind]).map(([heading, keys]) => (
        <fieldset key={heading}>
          <legend>{heading}</legend>
          {keys.split(" ").map(field)}
        </fieldset>
      ))}
      {kind !== "activity" && field("note")}
      <button disabled={busy} className="primary">
        {busy
          ? "Saving…"
          : kind === "activity"
            ? "Log activity"
            : "Save " + kind}
      </button>
    </form>
  );
}

export function Profile({ kind, r, data, timeline, open, edit, write, busy }) {
  const [job, choose] = useState("");
  const company = r.company || r.id;
  const canEdit = available(data, r);
  const jobs = rows(data.jobs).filter((j) =>
    kind === "company" ? j.company_ref === r.id : j.opportunity === r.id,
  );
  const children = (k) =>
    rows(data[k]).filter((item) =>
      kind === "company" ? item.company === r.id : item.contact === r.id,
    );
  const values = {
    ...r,
    company: r.company ? data.company[r.company].name : "",
    contact: data.contact[r.contact]?.name,
    primary: r.is_primary ? "Yes" : "No",
    retainThrough: r.expires ? day(r.expires - 1) : "",
  };
  const related = (k) => (
    <>
      <h3>{k === "contact" ? "Contacts" : "Opportunities"}</h3>
      {!children(k).length && <p>No linked records.</p>}
      {children(k).map((x) => (
        <button key={x.id} onClick={() => open(k, x)}>
          {x.name} · {x.stage || x.role}
          {x.is_primary ? " · Primary" : ""}
          {x.optOut ? " · Opted out" : ""}
        </button>
      ))}
    </>
  );
  return (
    <>
      <small>{r.id}</small>
      {canEdit && <RelatedWork kind={kind} id={r.id} />}
      <div className="bar">
        {canEdit ? (
          <>
            <button onClick={() => edit(kind, r)}>Edit</button>
            <button onClick={() => edit("activity", r)}>Add activity</button>
            {kind === "company" && (
              <>
                <button onClick={() => edit("contact", { company })}>
                  New contact
                </button>
                <button onClick={() => edit("opportunity", { company })}>
                  New opportunity
                </button>
                <button
                  onClick={() =>
                    confirm(
                      "Archive this company and exclude its contacts and opportunities from active views?",
                    ) && write("archive", { confirmed: true })
                  }
                >
                  Archive
                </button>
              </>
            )}
          </>
        ) : (
          <span>Archived company</span>
        )}
        {kind === "contact" && (
          <button
            className="danger"
            onClick={() =>
              confirm(
                "Erase the contact and its activity history? Linked opportunities will remain.",
              ) && write("erase", { confirmed: true })
            }
          >
            Erase contact
          </button>
        )}
      </div>
      {opted(data, r) && <p className="coverage">Opted out · Do not contact</p>}
      {r.company && (
        <button onClick={() => open("company", data.company[r.company])}>
          {companyName(data, r)} →
        </button>
      )}
      {r.contact && (
        <button onClick={() => open("contact", data.contact[r.contact])}>
          {values.contact} →
        </button>
      )}
      {Object.entries(groups[kind]).map(([heading, keys]) => (
        <div key={heading}>
          <h3>{heading}</h3>
          <dl className="profileGrid">
            {keys
              .split(" ")
              .filter((k) => values[k] !== "" && values[k] != null)
              .map((k) => (
                <div key={k}>
                  <dt>{labels[k]}</dt>
                  <dd>
                    {typeof values[k] === "boolean"
                      ? values[k]
                        ? "Yes"
                        : "No"
                      : values[k]}
                  </dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
      {kind === "company" && related("contact")}
      {kind !== "opportunity" && related("opportunity")}
      {kind !== "contact" && (
        <>
          <h3>Internal job orders</h3>
          {data.limited && (
            <p className="coverage">Recruitment counts may be incomplete.</p>
          )}
          {jobs.map((j) => (
            <p key={j.id}>
              {j.title} · {j.archived ? "Archived" : j.status} ·{" "}
              {j.applications} applications · {j.hires} hired
            </p>
          ))}
          {!jobs.length && <p>No linked orders.</p>}
          {canEdit && (
            <>
              <button
                onClick={() =>
                  edit("job", { company: data.company[company].name })
                }
              >
                New job order
              </button>
              <div className="bar">
                <select
                  aria-label="Existing job order"
                  value={job}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">Select unlinked order</option>
                  {rows(data.jobs)
                    .filter((j) => !j.company_ref && !j.archived)
                    .map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} · {j.company}
                      </option>
                    ))}
                </select>
                <button
                  disabled={!job || busy}
                  onClick={() =>
                    confirm(
                      "Link this job order without changing its original company name?",
                    ) &&
                    write("linkJob", {
                      confirmed: true,
                      fields: { job },
                      jobRevision: data.jobs[job].revision,
                    })
                  }
                >
                  Link job order
                </button>
              </div>
            </>
          )}
        </>
      )}
      {!!timeline?.sources.length && (
        <>
          <h3>Enquiry references</h3>
          {timeline.sources.map((s) => (
            <p key={s.reference}>
              {s.category} · {s.reference}
            </p>
          ))}
        </>
      )}
      {kind === "opportunity" && (
        <>
          <h3>Stage history</h3>
          {timeline?.history.map((h, i) => (
            <div className="activity" key={i}>
              {h.stage} {h.reason}
              <small>
                {stamp(h.at)} UTC · {h.actor}
              </small>
            </div>
          ))}
        </>
      )}
      <h3>Activity timeline</h3>
      {!timeline
        ? "Loading…"
        : [
            ...timeline.activities,
            ...timeline.events.filter((e) => e.kind !== "Activity logged"),
          ]
            .sort((a, b) => b.at - a.at)
            .map((a, i) => (
              <div className="activity" key={i}>
                {a.kind} {a.body}
                <small>
                  {stamp(a.at)} UTC · {a.actor}
                </small>
              </div>
            ))}
    </>
  );
}
