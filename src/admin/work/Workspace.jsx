import React, { useEffect, useRef, useState } from "react";
import { Bell, X, CheckCheck } from "lucide-react";
import {
  Context,
  useWork,
  labels,
  all,
  timing,
  title,
  errors,
  byTime,
} from "./model";
import { WorkDetails, WorkForm } from "./Editor";
import "./work.css";
export { WorkPage, Summary as WorkSummary } from "./Views";
const failure = (e) =>
  errors[e.code] || "Could not load or save operations. Please retry.";

export function WorkProvider({ api, view, updates, children }) {
  const [data, set] = useState(null),
    [panel, modal] = useState(null),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [status, info] = useState("");
  const ref = useRef(),
    generation = useRef(0),
    detail = useRef(0);
  useEffect(() => {
    if (status) {
      const t = setTimeout(() => info(""), 4000);
      return () => clearTimeout(t);
    }
  }, [status]);
  async function reload(op = "poll", payload = {}) {
    const ticket = ++generation.current;
    try {
      const result = await api(typeof op === "string" ? op : "list", payload);
      if (ticket === generation.current) {
        set(result);
        warn("");
      }
      return true;
    } catch (e) {
      if (ticket === generation.current) {
        warn(failure(e));
        set(null);
      }
      return false;
    }
  }
  useEffect(() => {
    reload();
    const timer = setInterval(() => {
      if (!document.hidden) reload();
    }, 60000);
    return () => {
      clearInterval(timer);
      generation.current++;
    };
  }, [view, updates, api]);
  useEffect(() => {
    if (!panel) return;
    if (
      !data ||
      (panel.r.id && !data.records[panel.r.id]) ||
      (panel.r.link && !data.targets[panel.r.link])
    ) {
      close();
      return;
    }
    if (!ref.current?.open) ref.current?.showModal();
  }, [panel, data]);
  function close() {
    detail.current++;
    modal(null);
    warn("");
  }
  function create(kind, link = "", category) {
    warn("");
    info("");
    modal({ mode: "edit", r: { kind, link, category } });
  }
  async function show(r) {
    const ticket = ++detail.current;
    warn("");
    info("");
    if (["booking", "follow"].includes(r.kind) || r.external) {
      modal({ mode: "view", r });
      return;
    }
    modal({ mode: "loading", r });
    try {
      const { record } = await api("detail", { id: r.id });
      if (ticket === detail.current) modal({ mode: "view", r: record });
    } catch (e) {
      if (ticket === detail.current) {
        modal({ mode: "error", r });
        warn(failure(e));
      }
    }
  }
  async function save(payload) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const result = await api("save", payload);
      generation.current++;
      set(result);
      close();
      info("Changes saved.");
    } catch (e) {
      warn(failure(e));
    } finally {
      wait(false);
    }
  }
  return (
    <Context.Provider value={{ data, create, show, reload, error }}>
      {children}
      {status && (
        <button className="workToast" role="status" onClick={() => info("")}>
          {status} <X />
        </button>
      )}
      {panel && data && (
        <div className="ats work">
          <dialog
            ref={ref}
            aria-labelledby="workTitle"
            onCancel={(e) => {
              e.preventDefault();
              if (!busy) close();
            }}
          >
            <div className="bar">
              <h2 id="workTitle">
                {panel.mode === "edit"
                  ? (panel.r.id ? "Edit " : "New ") +
                    labels[panel.r.kind].toLowerCase()
                  : title(panel.r, data)}
              </h2>
              <button disabled={busy} aria-label="Close record" onClick={close}>
                <X />
              </button>
            </div>
            {panel.mode === "loading" ? (
              "Loading…"
            ) : panel.mode === "edit" ? (
              <WorkForm
                key={panel.r.kind}
                r={panel.r}
                save={save}
                busy={busy}
              />
            ) : panel.mode === "view" ? (
              <WorkDetails
                r={panel.r}
                save={save}
                busy={busy}
                edit={() => modal({ ...panel, mode: "edit" })}
              />
            ) : null}
            {error && <p role="alert">{error}</p>}
          </dialog>
        </div>
      )}
    </Context.Provider>
  );
}
export function BellMenu() {
  const { data, show, reload, error } = useWork();
  const [open, toggle] = useState(false);
  const menu = useRef();
  const items = data?.notifications || [],
    unread = items.filter((n) => !n.read);
  useEffect(() => {
    const outside = (e) => {
      if (!menu.current?.contains(e.target) || e.key === "Escape")
        toggle(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", outside);
    };
  }, []);
  return (
    <div ref={menu} className="bell">
      <button
        aria-expanded={open}
        aria-label={"Notifications · " + unread.length + " unread"}
        onClick={() => {
          toggle(!open);
          if (!open) reload("list");
        }}
      >
        <Bell />
        {unread.length > 0 && <b>{unread.length}</b>}
      </button>
      {open && (
        <div className="notices">
          <div className="bar">
            <h2>Notifications</h2>
            <button
              disabled={!unread.length}
              onClick={() => reload("seen", { keys: unread.map((n) => n.key) })}
            >
              <CheckCheck />
              Mark all as read
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {data && !items.length && <p>No current reminders.</p>}
          {items.map((n) => {
            const r = data.records[n.id];
            return (
              <div key={n.key} className={n.read ? "seen" : "unread"}>
                <button
                  onClick={() => {
                    toggle(false);
                    show(r);
                    if (!n.read) reload("seen", { keys: [n.key] });
                  }}
                >
                  {n.reason} · {title(r, data)} · {timing(r)}
                </button>
                {!n.read && (
                  <button onClick={() => reload("seen", { keys: [n.key] })}>
                    Mark as read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function RelatedWork({ kind, id }) {
  const { data, create, show } = useWork();
  const key = kind + ":" + id;
  if (!data?.targets[key]) return null;
  const matches = all(data.records)
    .filter(
      (r) =>
        r.link === key ||
        (kind === "candidate" &&
          r.kind === "interview" &&
          data.targets[r.link]?.candidate === id),
    )
    .sort(byTime);
  return (
    <div className="relatedWork">
      <div className="bar">
        <button onClick={() => create("task", key)}>Add task</button>
        {kind === "application" && (
          <button onClick={() => create("interview", key)}>
            Schedule interview
          </button>
        )}
        {["company", "opportunity", "contact"].includes(kind) && (
          <button onClick={() => create("meeting", key)}>Add meeting</button>
        )}
        {["candidate", "job", "company"].includes(kind) && (
          <button onClick={() => create("document", key)}>
            Add document record
          </button>
        )}
      </div>
      {matches.length > 0 && (
        <details>
          <summary>Operational records · {matches.length}</summary>
          {matches.map((r) => (
            <button key={r.id} onClick={() => show(r)}>
              {labels[r.kind]} · {r.title} · {timing(r)} · {r.status}
            </button>
          ))}
        </details>
      )}
    </div>
  );
}
