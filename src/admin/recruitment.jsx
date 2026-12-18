import React, { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { day, name, stamp, kinds, values, message, warning } from "./ats/model";
import { Editor, Details } from "./ats/Profiles";
import { Board } from "./ats/Board";
import { Listing } from "./ats/Listing";
import "./recruitment.css";

export function PipelineMetrics({ ats }) {
  const [data, set] = useState();
  useEffect(() => {
    ats("metrics")
      .then(set)
      .catch(() => set(null));
  }, [ats]);
  return (
    <section className="atsMetrics">
      <h2>Recruitment · current</h2>
      {data === undefined ? (
        "Loading…"
      ) : !data ? (
        "Recruitment metrics unavailable."
      ) : (
        <>
          {data.limited && <p className="coverage">{warning}</p>}
          <div className="totals">
            {Object.entries(data.metrics).map(([label, n]) => (
              <div key={label}>
                {label}
                <strong>{n}</strong>
              </div>
            ))}
          </div>
          <div className="distribution">
            {Object.entries(data.stages).map(([stage, n]) => (
              <div key={stage}>
                {stage} · {n}
                <meter
                  value={n}
                  max={Math.max(1, ...Object.values(data.stages))}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function SubmissionActions({ row, ats }) {
  const supported = ["TALENT_NETWORK", "JOOBLE"].includes(row.type);
  const [data, set] = useState(),
    [id, choose] = useState(""),
    [status, info] = useState(""),
    [busy, wait] = useState(false);
  const source = { type: row.type, ref: row.ref };
  useEffect(() => {
    if (supported)
      ats("source", source)
        .then(set)
        .catch((e) => info(message(e)));
  }, [row]);
  if (row.type === "SHARED_CV")
    return (
      <p className="coverage">
        Delivery receipt only. No candidate identity is available for import.
      </p>
    );
  if (!supported) return null;
  if (!data)
    return <p role="status">{status || "Checking recruitment permission…"}</p>;
  if (data.linked)
    return <p role="status">{status || "Linked to a candidate."}</p>;
  const target = data.options.find((x) => x.id === id);
  async function submit(link) {
    const deadline = stamp(Math.min(data.expires, target?.expires ?? Infinity));
    if (
      !window.confirm(
        link
          ? "Link this submission to " +
              name(target) +
              "? Existing profile fields stay unchanged. The entire profile and applications will expire by " +
              deadline +
              " UTC."
          : "Create a candidate from this submission? Retain until " +
              deadline +
              " UTC.",
      )
    )
      return;
    wait(true);
    try {
      await ats(link ? "link" : "import", {
        ...source,
        confirmed: true,
        ...(link ? { id, revision: target.revision } : {}),
      });
      info(link ? "Submission linked." : "Candidate created.");
      set({ linked: true });
    } catch (e) {
      info(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="sourceActions">
      <h2>Recruitment</h2>
      {data.matches.length ? (
        <p className="coverage">
          Possible duplicate. Only matching active profiles can be linked.
        </p>
      ) : (
        <button disabled={busy} onClick={() => submit(false)}>
          <Plus />
          Create Candidate
        </button>
      )}
      <select
        aria-label="Existing candidate"
        value={id}
        onChange={(e) => choose(e.target.value)}
      >
        <option value="">Select candidate</option>
        {data.options.map((r) => (
          <option key={r.id} value={r.id}>
            {name(r)} · {r.email || r.id.slice(0, 8)}
          </option>
        ))}
      </select>
      <button disabled={busy || !target} onClick={() => submit(true)}>
        Link to Existing Candidate
      </button>
      <p role="status">{busy ? "Saving…" : status}</p>
    </div>
  );
}

export function Recruitment({ view, ats }) {
  const kind =
    view === "Candidates"
      ? "candidate"
      : view === "Job Orders"
        ? "job"
        : "application";
  const [data, set] = useState(),
    [modal, show] = useState(),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [status, info] = useState("");
  const dialog = useRef(),
    generation = useRef(0);
  async function refresh() {
    warn("");
    wait(true);
    try {
      set(await ats("list"));
    } catch (e) {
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
    const deadlines = values(data.candidates).map((c) => c.expires);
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
    if (modal) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    }
  }, [modal]);
  function close() {
    generation.current++;
    show(null);
    warn("");
  }
  function edit(k, r = {}) {
    warn("");
    info("");
    show({
      kind: k,
      fields: r.expires ? { ...r, retainThrough: day(r.expires - 1) } : r,
    });
  }
  async function open(k, id) {
    const ticket = ++generation.current;
    warn("");
    info("");
    show({ kind: k });
    try {
      const detail = await ats("detail", { kind: k, id });
      if (ticket === generation.current) show({ kind: k, detail });
    } catch (e) {
      if (ticket === generation.current) {
        show(null);
        warn(message(e));
      }
    }
  }
  async function save(op, params) {
    if (busy) return;
    wait(true);
    warn("");
    info("");
    try {
      const next = await ats(op, params);
      set(next);
      close();
      info(
        op === "archive"
          ? "Archived."
          : op === "erase"
            ? "Profile erased."
            : "Changes saved.",
      );
    } catch (e) {
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  const feedback = (
    <>
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </>
  );
  return (
    <div className="ats">
      <div className="bar">
        <h1>{view}</h1>
        <button disabled={busy} onClick={refresh}>
          Refresh
        </button>
        <button
          className="primary"
          disabled={!data || busy || (!data.approved && kind !== "job")}
          onClick={() => edit(kind)}
        >
          <Plus />
          New {kinds[kind]}
        </button>
      </div>
      {!modal && feedback}
      {busy && !modal && <p>Loading…</p>}
      {data?.limited && <p className="coverage">{warning}</p>}
      {data &&
        (kind === "application" ? (
          <Board data={data} open={open} save={save} busy={busy} />
        ) : (
          <Listing kind={kind} data={data} open={open} />
        ))}
      {modal && (
        <dialog
          ref={dialog}
          aria-labelledby="atsTitle"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) close();
          }}
        >
          <div className="bar">
            <h2 id="atsTitle">
              {modal.fields ? (modal.fields.id ? "Edit " : "New ") : ""}
              {kinds[modal.kind]}
            </h2>
            <button disabled={busy} aria-label="Close" onClick={close}>
              <X />
            </button>
          </div>
          {modal.fields ? (
            <Editor
              kind={modal.kind}
              record={modal.fields}
              data={data}
              save={save}
              busy={busy}
            />
          ) : modal.detail ? (
            <Details
              detail={modal.detail}
              kind={modal.kind}
              data={data}
              edit={edit}
              open={open}
              save={save}
              busy={busy}
            />
          ) : (
            "Loading…"
          )}
          {feedback}
        </dialog>
      )}
    </div>
  );
}
