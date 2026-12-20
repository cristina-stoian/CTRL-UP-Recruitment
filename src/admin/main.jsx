import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ClipboardList,
  Files,
  MessagesSquare,
  Building2,
  ContactRound,
  TrendingUp,
  LayoutDashboard,
  Users,
  BriefcaseBusiness,
  Columns3,
  Inbox,
  PanelLeft,
  Eye,
  EyeOff,
  LogOut,
  ChevronDown,
  X,
  ArrowRight,
  ArrowDownUp,
  CalendarDays,
} from "lucide-react";
import "./operations.css";
import {
  WorkProvider,
  BellMenu,
  WorkSummary,
  WorkPage,
} from "./work/Workspace";
import { CRM, CommercialMetrics, EnquiryActions } from "./crm/Workspace";
import { Recruitment, PipelineMetrics, SubmissionActions } from "./recruitment";

const groups = {
  Workspace: ["Overview", "Inbox"],
  Recruitment: [
    "Candidates",
    "Job Orders",
    "Recruitment Pipeline",
    "Interviews",
  ],
  "Business Development": ["Companies", "Contacts", "Sales Pipeline"],
  Operations: ["Calendar", "Tasks", "Documents"],
  Intelligence: ["Reports"],
  Administration: [
    "Settings",
    "Users & Permissions",
    "Integrations",
    "Audit Log",
  ],
};
const routes = {
  Interviews: MessagesSquare,
  Calendar: CalendarDays,
  Tasks: ClipboardList,
  Documents: Files,
  Companies: Building2,
  Contacts: ContactRound,
  "Sales Pipeline": TrendingUp,
  Overview: LayoutDashboard,
  Inbox,
  Candidates: Users,
  "Job Orders": BriefcaseBusiness,
  "Recruitment Pipeline": Columns3,
};
const categories = {
  GENERAL_CONTACT: "General contact",
  TALENT_NETWORK: "Talent network",
  HIRING_REQUEST: "Hiring request",
  COMMERCIAL_PROPOSAL: "Proposal",
  RECRUITMENT_PARTNERSHIP: "Partnership",
  JOOBLE: "Jooble",
  SHARED_CV: "Shared CV",
  BOOKING: "Booking",
};
const stamp = (t) =>
  new Date(t * 1000).toISOString().slice(0, 16).replace("T", " ");
const defaults = {
  category: "",
  search: "",
  page: 1,
  ascending: false,
  from: "",
  to: "",
};
function sessionEnded(error) {
  return ["AUTH_REQUIRED", "SESSION_EXPIRED"].includes(error.code);
}
async function request(action, fields = {}) {
  const response = await fetch("/api/admin/index.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...fields, action }),
    cache: "no-store",
  });
  if (!response.ok)
    throw { status: response.status, ...(await response.json()) };
  return response.json();
}
function Brand() {
  return (
    <div className="brand">
      Ctrl<span>Up</span>
      <small>Operations</small>
    </div>
  );
}
function Login({ enter, message }) {
  const [show, toggle] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(message);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      enter(await request("login", Object.fromEntries(new FormData(e.target))));
    } catch (err) {
      setBusy(false);
      setError(
        err.status === 429
          ? "Too many attempts. Try again in 15 minutes."
          : err.code === "INVALID_CREDENTIALS"
            ? "Check your email and password."
            : "Sign-in unavailable.",
      );
    }
  }
  return (
    <main className="login">
      <form onSubmit={submit}>
        <Brand />
        <h1>Sign in</h1>
        <label>
          Email address
          <input name="email" autoComplete="username" type="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            autoComplete="current-password"
            type={show ? "text" : "password"}
            required
          />
        </label>
        <button
          className="eye"
          type="button"
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => toggle(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          {busy ? "Signing in…" : "Sign in"}
          <ArrowRight />
        </button>
      </form>
    </main>
  );
}
function Details({ row, close, ats, crm }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={close}>
      <button aria-label="Close" onClick={() => ref.current.close()}>
        <X />
      </button>
      <h2>{categories[row.type]}</h2>
      {row.ref}
      <p>{stamp(row.time)} UTC</p>
      <EnquiryActions crm={crm} row={row} />
      <SubmissionActions row={row} ats={ats} />
      <dl>
        {Object.entries(row.details).map(([k, v]) => (
          <div key={k}>
            <dt>{k.replace(/([a-z])([A-Z])/g, "$1 $2")}</dt>
            <dd>
              {v && typeof v === "object"
                ? Object.values(v).join(" · ")
                : String(v ?? "")}
            </dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
}
function Summary({ data }) {
  const stats = {
    "All registrations": data.total,
    "New registrations": data.fresh,
    "Company enquiries": data.business,
    Submissions: data.count,
  };
  return (
    <>
      <section className="stats">
        {Object.entries(stats).map(([label, n]) => (
          <div key={label}>
            {label}
            <strong>{n}</strong>
          </div>
        ))}
      </section>
      <div className="split">
        <section>
          <h2>Daily submissions · UTC</h2>
          {Object.entries(data.days)
            .slice(0, 5)
            .map(([day, n]) => (
              <div className="line" key={day}>
                {day}
                <meter
                  min="0"
                  max={Math.max(...Object.values(data.days))}
                  value={n}
                />
                {n}
              </div>
            ))}
          {!data.count && "No submissions in the available records."}
        </section>
        <section>
          <h2>
            <CalendarDays /> Next meetings · UTC
          </h2>
          {data.meetings.map((m, i) => (
            <div className="line" key={i}>
              {stamp(m.time)} · {m.name} · {m.topic}
            </div>
          ))}
          {!data.meetings.length &&
            (data.unavailable.includes("Bookings")
              ? "Booking data unavailable."
              : "No confirmed meetings ahead.")}
        </section>
      </div>
    </>
  );
}
function Workspace({ user, exit }) {
  const [view, setView] = useState("Overview"),
    [open, toggle] = useState(innerWidth > 800);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 801px)");
    const resize = () => toggle(desktop.matches);
    desktop.addEventListener("change", resize);
    return () => desktop.removeEventListener("change", resize);
  }, []);
  const [filter, set] = useState({
    ...defaults,
    from: stamp(Date.now() / 1000 - 29 * 86400).slice(0, 10),
  });
  const [data, load] = useState(),
    [row, select] = useState(),
    [error, warn] = useState("");
  const [remaining, resetClock] = useState({ seconds: user.remaining });
  useEffect(() => {
    const idle = setTimeout(
      () => exit("Session expired. Sign in again."),
      remaining.seconds * 1000,
    );
    return () => clearTimeout(idle);
  }, [remaining]);
  const overview = view === "Overview";
  const recruitment = !overview && view !== "Inbox";
  const [updates, bump] = useState(0);
  const authenticated = useCallback(
    async (action, op, payload = {}) => {
      try {
        const result = await request(action, {
          ...payload,
          op,
          csrf: user.csrf,
        });
        if (op !== "poll") resetClock({ seconds: result.remaining });
        if (action !== "work" && result.saved) bump((n) => n + 1);
        return result;
      } catch (e) {
        if (e.status === 403) exit("Session expired. Sign in again.");
        throw e;
      }
    },
    [user.csrf],
  );
  const ats = useCallback(
    (op, payload) => authenticated("ats", op, payload),
    [authenticated],
  );
  const crm = useCallback(
    (op, payload) => authenticated("crm", op, payload),
    [authenticated],
  );
  const work = useCallback(
    (op, payload) => authenticated("work", op, payload),
    [authenticated],
  );
  function change(values) {
    set({ ...filter, page: 1, ...values });
  }
  function visit(name) {
    warn("");
    setView(name);
    set({ ...defaults, from: filter.from, to: filter.to });
    if (innerWidth <= 800) toggle(false);
  }
  useEffect(() => {
    if (recruitment) return;
    let active = true;
    load(null);
    warn("");
    const timer = setTimeout(
      () =>
        request("read", { ...filter, csrf: user.csrf })
          .then((d) => {
            if (active) {
              load(d);
              resetClock({ seconds: d.remaining });
            }
          })
          .catch((e) => {
            if (!active) return;
            if (sessionEnded(e)) exit("Session expired. Sign in again.");
            else if (e.status === 403) exit("Access denied. Sign in again.");
            else warn("Could not load submissions.");
          }),
      240,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filter, recruitment]);
  async function logout() {
    try {
      await request("logout", { csrf: user.csrf });
      exit("");
    } catch (e) {
      if (sessionEnded(e)) exit("");
      else if (e.code === "FORBIDDEN") exit("Access denied.");
      else warn("Sign out failed. Please retry.");
    }
  }
  return (
    <WorkProvider api={work} view={view} updates={updates}>
      <div className="shell">
        {open && (
          <>
            <div className="shade" onClick={() => toggle(false)} />
            <aside>
              <button
                className="mobileClose"
                aria-label="Close navigation"
                onClick={() => toggle(false)}
              >
                <X />
              </button>
              <Brand />
              {Object.entries(groups).map(
                ([name, items]) =>
                  items.some((i) => routes[i]) && (
                    <nav key={name}>
                      <small>{name}</small>
                      {items.map((i) => {
                        const Icon = routes[i];
                        return (
                          Icon && (
                            <button
                              key={i}
                              aria-current={view === i ? "page" : undefined}
                              onClick={() => visit(i)}
                            >
                              <Icon />
                              {i}
                            </button>
                          )
                        );
                      })}
                    </nav>
                  ),
              )}
            </aside>
          </>
        )}
        <main>
          <header>
            <button
              aria-label="Toggle navigation"
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              <PanelLeft />
            </button>
            <span>Workspace / {view}</span>
            <BellMenu />
            <details>
              <summary>
                {user.email}
                <ChevronDown />
              </summary>
              <button onClick={logout}>
                <LogOut /> Sign out
              </button>
            </details>
          </header>
          <article>
            {recruitment ? (
              <>
                {error && <p role="alert">{error}</p>}
                {groups.Operations.includes(view) || view === "Interviews" ? (
                  <WorkPage view={view} />
                ) : groups["Business Development"].includes(view) ? (
                  <CRM key={view} view={view} crm={crm} />
                ) : (
                  <Recruitment key={view} view={view} ats={ats} />
                )}
              </>
            ) : (
              <>
                <div className="bar">
                  <h1>{view}</h1>
                  {["from", "to"].map((k) => (
                    <label key={k}>
                      {k}
                      <input
                        type="date"
                        value={filter[k]}
                        onChange={(e) => change({ [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                {!overview && (
                  <div className="bar">
                    <input
                      type="search"
                      aria-label="Search"
                      placeholder="Search submissions"
                      value={filter.search}
                      onChange={(e) => change({ search: e.target.value })}
                    />
                    <select
                      aria-label="Category"
                      value={filter.category}
                      onChange={(e) => change({ category: e.target.value })}
                    >
                      <option value="">All categories</option>
                      {Object.entries(categories).map(([v, n]) => (
                        <option key={v} value={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => change({ ascending: !filter.ascending })}
                    >
                      <ArrowDownUp />
                      {filter.ascending ? "Oldest" : "Newest"} first
                    </button>
                  </div>
                )}
                {error && <p role="alert">{error}</p>}
                {!data && !error && "Loading…"}
                {data && (
                  <>
                    {data.unavailable.length > 0 && (
                      <p role="status" className="coverage">
                        Partial results. Missing or unreadable sources include{" "}
                        {data.unavailable.join(", ")}.
                      </p>
                    )}
                    {overview && (
                      <>
                        <WorkSummary />
                        <Summary data={data} />
                        <PipelineMetrics ats={ats} />
                        <CommercialMetrics crm={crm} />
                      </>
                    )}
                    <section>
                      <div className="bar">
                        <h2>
                          {overview
                            ? "Recent submissions"
                            : data.count + " submissions"}
                        </h2>
                        {overview && (
                          <button onClick={() => visit("Inbox")}>
                            Open inbox <ArrowRight />
                          </button>
                        )}
                      </div>
                      <div className="scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Received · UTC</th>
                              <th>Category</th>
                              <th>Contact</th>
                              <th>Reference</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.rows.slice(0, overview ? 5 : 15).map((r) => {
                              const d = r.details;
                              return (
                                <tr key={r.ref} onClick={() => select(r)}>
                                  <td>{stamp(r.time)}</td>
                                  <td>{categories[r.type]}</td>
                                  <td>
                                    {d.fullName ||
                                      d.Name ||
                                      d.name ||
                                      d["Full name"] ||
                                      [d["First name"], d["Last name"]]
                                        .filter(Boolean)
                                        .join(" ") ||
                                      d.company ||
                                      d.email ||
                                      "—"}
                                  </td>
                                  <td>
                                    <button>{r.ref}</button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      {!data.count && (
                        <p>No matching submissions in the available records.</p>
                      )}
                      {!overview && (
                        <footer>
                          <button
                            disabled={filter.page === 1}
                            onClick={() => change({ page: filter.page - 1 })}
                          >
                            Previous
                          </button>
                          {filter.page}
                          <button
                            disabled={filter.page * 15 >= data.count}
                            onClick={() => change({ page: filter.page + 1 })}
                          >
                            Next
                          </button>
                        </footer>
                      )}
                    </section>
                  </>
                )}
              </>
            )}
          </article>
        </main>
        {row && (
          <Details crm={crm} ats={ats} row={row} close={() => select(null)} />
        )}
      </div>
    </WorkProvider>
  );
}
function App() {
  const [user, enter] = useState(),
    [message, set] = useState("");
  function exit(msg) {
    set(msg);
    enter(null);
  }
  useEffect(() => {
    request("session")
      .then((session) => {
        if (session.authenticated === true) enter(session);
        else exit(session.expired ? "Session expired. Sign in again." : "");
      })
      .catch(() => exit("Operations unavailable."));
  }, []);
  return user === undefined ? null : user ? (
    <Workspace user={user} exit={exit} />
  ) : (
    <Login enter={enter} message={message} />
  );
}
createRoot(document.getElementById("root")).render(<App />);
