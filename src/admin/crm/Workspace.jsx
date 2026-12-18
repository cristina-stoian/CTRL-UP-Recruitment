import React, { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { Editor } from "../ats/Profiles";
import { Board, Listing } from "./Views";
import { Form, Profile } from "./Forms";
import { message, rows, totals } from "./model";
import "./crm.css";

export function CommercialMetrics({ crm }) {
  const [data, set] = useState();
  useEffect(() => {
    crm("metrics")
      .then(set)
      .catch(() => set(null));
  }, [crm]);
  return (
    <section className="atsMetrics crmMetrics">
      <h2>Commercial activity · current</h2>
      {data === undefined ? (
        "Loading…"
      ) : !data ? (
        "Commercial metrics unavailable."
      ) : (
        <>
          <div className="totals">
            {Object.entries(data.counts).map(([label, n]) => (
              <div key={label}>
                {label}
                <strong>{n}</strong>
              </div>
            ))}
          </div>
          <p>Estimated open pipeline · {totals(data.amounts)}</p>
        </>
      )}
    </section>
  );
}

export function EnquiryActions({ row, crm }) {
  const supported =
    [
      "HIRING_REQUEST",
      "COMMERCIAL_PROPOSAL",
      "RECRUITMENT_PARTNERSHIP",
    ].includes(row.type) ||
    (row.type === "GENERAL_CONTACT" &&
      row.details["Enquiry type"] === "company");
  const [data, set] = useState(),
    [id, choose] = useState(""),
    [status, info] = useState(""),
    [busy, wait] = useState(false);
  const ref = row.ref;
  async function refresh() {
    set(await crm("source", { ref }));
  }
  useEffect(() => {
    if (supported) refresh().catch((e) => info(message(e)));
  }, [row]);
  if (!supported) return null;
  if (!data) return <p>{status || "Checking company reference…"}</p>;
  const target = data.options.find((c) => c.id === (data.link?.company || id));
  async function save(op, fields, distinct = false) {
    const opportunity = !!fields;
    const link = op === "linkSource";
    if (
      !distinct &&
      !confirm(
        opportunity
          ? "Create a new opportunity for " + target.name + "?"
          : link
            ? "Link this enquiry to " + target.name + "?"
            : "Create a prospect named " + data.company.name + "?",
      )
    )
      return;
    wait(true);
    try {
      await crm(op, {
        ref,
        confirmed: true,
        distinct,
        kind: opportunity ? "opportunity" : "company",
        fields: fields || {},
        ...(link ? { id, revision: target.revision } : {}),
      });
      await refresh();
      info(
        opportunity
          ? "Opportunity created."
          : link
            ? "Enquiry linked."
            : "Company created.",
      );
    } catch (e) {
      if (
        e.code === "SIMILAR_NAME" &&
        confirm("A company with this name exists. Create a distinct company?")
      )
        return save(op, fields, true);
      info(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="sourceActions">
      <h2>Business development</h2>
      {!data.link ? (
        <>
          <button disabled={busy} onClick={() => save("save")}>
            Create Company
          </button>
          <select
            aria-label="Existing company"
            value={id}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Select company</option>
            {data.options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.website || c.city || c.id.slice(0, 6)}
              </option>
            ))}
          </select>
          <button disabled={!target || busy} onClick={() => save("linkSource")}>
            Link to Existing Company
          </button>
          <p>Link a company first to create an opportunity.</p>
        </>
      ) : !target ? (
        <p>Linked company archived.</p>
      ) : (
        <>
          <p>Linked to {target.name}</p>
          {data.link.opportunity ? (
            <p>Commercial opportunity linked.</p>
          ) : (
            <form
              className="atsForm"
              onSubmit={(e) => {
                e.preventDefault();
                save("save", {
                  ...data.deal,
                  company: target.id,
                  stage: "New Lead",
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                });
              }}
            >
              <label>
                Opportunity name
                <input required name="name" />
              </label>
              <label>
                Service or requirement
                <input
                  required
                  name="service"
                  defaultValue={data.deal.service}
                />
              </label>
              <button disabled={busy}>Create Commercial Opportunity</button>
            </form>
          )}
        </>
      )}
      <p role="status">{busy ? "Saving…" : status}</p>
    </div>
  );
}

export function CRM({ view, crm }) {
  const kind =
    view === "Companies"
      ? "company"
      : view === "Contacts"
        ? "contact"
        : "opportunity";
  const [data, set] = useState(),
    [panel, show] = useState(),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [status, info] = useState("");
  const modal = useRef(),
    generation = useRef(0);
  function close() {
    generation.current++;
    show(null);
    warn("");
  }
  async function refresh() {
    warn("");
    wait(true);
    try {
      set(await crm("list"));
    } catch (e) {
      set(null);
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!data) return;
    const deadlines = rows(data.contact).map((c) => c.expires);
    if (!deadlines.length) return;
    const timer = setTimeout(
      () => {
        close();
        set(null);
        refresh();
      },
      Math.min(
        2147483647,
        Math.max(1, Math.min(...deadlines) * 1000 - Date.now() + 100),
      ),
    );
    return () => clearTimeout(timer);
  }, [data]);
  useEffect(() => {
    if (panel) {
      modal.current.showModal();
      modal.current.scrollTop = 0;
    }
  }, [panel?.record, panel?.mode]);
  async function open(type, record) {
    const ticket = ++generation.current;
    warn("");
    info("");
    show({ mode: "view", type, record });
    try {
      const timeline = await crm("timeline", { kind: type, id: record.id });
      if (ticket === generation.current)
        show({ mode: "view", type, record, timeline });
    } catch (e) {
      if (ticket === generation.current) {
        close();
        warn(message(e));
        refresh();
      }
    }
  }
  function edit(type, record = {}) {
    generation.current++;
    warn("");
    info("");
    show({ mode: "edit", type, record, parent: panel });
  }
  async function write(op, payload, distinct = false) {
    if (busy) return;
    warn("");
    info("");
    wait(true);
    const context = panel?.mode === "view" ? panel : panel?.parent;
    const args = {
      kind: context?.type,
      id: context?.record.id,
      revision: context?.record.revision,
      ...payload,
      distinct,
    };
    try {
      try {
        await crm(op, args);
      } catch (e) {
        if (
          e.code !== "SIMILAR_NAME" ||
          !confirm(
            "A company with this name exists. Create or save a distinct company?",
          )
        )
          throw e;
        await crm(op, { ...args, distinct: true });
      }
      close();
      await refresh();
      info(
        op === "archive"
          ? "Company archived."
          : op === "erase"
            ? "Contact erased."
            : "Changes saved.",
      );
    } catch (e) {
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  function submit(fields, confirmed) {
    if (panel.type === "activity") return write("activity", { fields });
    return write("save", {
      kind: panel.type,
      id: panel.record.id,
      revision: panel.record.revision,
      fields,
      confirmed,
    });
  }
  const feedback = (
    <>
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </>
  );
  return (
    <div className="ats crm">
      <div className="bar">
        <h1>{view}</h1>
        <button disabled={busy} onClick={refresh}>
          Refresh
        </button>
        <button
          disabled={!data || busy}
          className="primary"
          onClick={() => edit(kind)}
        >
          <Plus />
          New {kind}
        </button>
      </div>
      {!panel && feedback}
      {busy && !panel && <p>Loading…</p>}
      {data &&
        (kind === "opportunity" ? (
          <Board data={data} busy={busy} write={write} open={open} />
        ) : (
          <Listing kind={kind} data={data} open={open} />
        ))}
      {panel && (
        <dialog
          ref={modal}
          aria-labelledby="crmTitle"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) close();
          }}
        >
          <div className="bar">
            <h2 id="crmTitle">
              {panel.mode === "view"
                ? panel.record.name
                : panel.type === "job"
                  ? "New internal job order"
                  : panel.type === "activity"
                    ? "Add activity"
                    : (panel.record.id ? "Edit " : "New ") + panel.type}
            </h2>
            <button aria-label="Close" disabled={busy} onClick={close}>
              <X />
            </button>
          </div>
          {panel.mode === "view" ? (
            <Profile
              key={panel.record.id}
              kind={panel.type}
              r={panel.record}
              data={data}
              timeline={panel.timeline}
              open={open}
              edit={edit}
              busy={busy}
              write={write}
            />
          ) : panel.type === "job" ? (
            <Editor
              lockCompany
              kind="job"
              record={panel.record}
              data={data}
              busy={busy}
              save={(_, args) => {
                if (confirm("Create and link this internal job order?"))
                  write("createJob", { fields: args.fields, confirmed: true });
              }}
            />
          ) : (
            <Form
              kind={panel.type}
              record={panel.record}
              data={data}
              busy={busy}
              submit={submit}
            />
          )}
          {feedback}
        </dialog>
      )}
    </div>
  );
}
