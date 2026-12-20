import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { day, stamp } from "../ats/model";
import {
  all,
  byTime,
  labels,
  openTask,
  scheduled,
  sync,
  timing,
  title,
  useWork,
} from "./model";

function Entry({ r, compact = false }) {
  const { show, data } = useWork();
  return (
    <button
      className={"workEntry " + r.kind}
      onClick={() => show(r)}
      title={title(r, data)}
    >
      <time>{compact ? r.calendar?.slice(11) || "Due" : timing(r)}</time>
      <span>
        {title(r, data)}
        {!compact && (
          <small>
            {labels[r.kind]} · {sync(r)}
            {r.calendar ? " · " + r.status : ""}
          </small>
        )}
      </span>
    </button>
  );
}
export function Summary() {
  const { data, show } = useWork();
  if (!data) return null;
  const records = all(data.records),
    events = records.filter(scheduled).sort(byTime);
  const appointments = events.filter((r) =>
    r.calendar?.startsWith(data.calendarDay),
  );
  const interviews = events.filter(
    (r) => r.kind === "interview" && r.start >= data.now,
  );
  const tasks = records.filter(openTask);
  const follow = records
    .filter((r) => r.kind === "follow" && r.due >= data.today)
    .sort(byTime);
  const stats = {
    "Today’s appointments": appointments.length,
    "Upcoming interviews": interviews.length,
    "Open tasks": tasks.length,
    "Overdue tasks": tasks.filter((r) => r.due < data.today).length,
    "Upcoming follow-ups": follow.length,
  };
  return (
    <section className="atsMetrics daily">
      <h2>Operations · today</h2>
      {!data.bookingsAvailable && (
        <p className="coverage">Website bookings unavailable.</p>
      )}
      <div className="dailyStats">
        {Object.entries(stats).map(([label, n]) => (
          <div key={label}>
            {label}
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="dailyGrid">
        <div>
          <h3>Appointments · Bucharest</h3>
          {appointments.slice(0, 4).map((r) => (
            <Entry key={r.id} r={r} />
          ))}
          {!appointments.length && <p>No appointments recorded today.</p>}
        </div>
        <div>
          <h3>Recent operational activity</h3>
          {data.activity.slice(0, 4).map((a, i) => {
            const r = data.records[a.record];
            return (
              <button key={i} className="workEntry" onClick={() => show(r)}>
                <time>{stamp(a.at)} UTC</time>
                <span>
                  {a.change} · {title(r, data)}
                </span>
              </button>
            );
          })}
          {!data.activity.length && <p>No activity recorded yet.</p>}
        </div>
      </div>
    </section>
  );
}

const iso = (d) => d.toISOString().slice(0, 10);
const shift = (date, n) => {
  const d = new Date(date + "T12:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const monday = (date) =>
  shift(date, -((new Date(date + "T12:00Z").getUTCDay() + 6) % 7));
const fmt = (date, opts) =>
  new Date(date + "T12:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    ...opts,
  });
const types = ["booking", "interview", "meeting", "follow", "task"];
function Calendar() {
  const { data, create } = useWork();
  const [mode, setMode] = useState("Month"),
    [date, setDate] = useState(data.calendarDay),
    [kind, filter] = useState("");
  const first = date.slice(0, 7) + "-01";
  const start =
    mode === "Month" ? monday(first) : mode === "Week" ? monday(date) : date;
  const n = mode === "Month" ? 42 : mode === "Week" ? 7 : 31;
  const dates = Array.from({ length: n }, (_, i) => shift(start, i));
  const records = all(data.records)
    .filter(
      (r) =>
        types.includes(r.kind) &&
        (!kind || kind === r.kind) &&
        (r.kind !== "task" || openTask(r)) &&
        !["Cancelled", "cancelled"].includes(r.status),
    )
    .sort(byTime);
  const entries = dates.map((key) => [
    key,
    records.filter((r) => timing(r).slice(0, 10) === key),
  ]);
  function step(direction) {
    if (mode === "Month") {
      const d = new Date(first + "T12:00Z");
      d.setUTCMonth(d.getUTCMonth() + direction);
      setDate(iso(d));
    } else setDate(shift(date, direction * n));
  }
  return (
    <>
      <div className="bar">
        <button className="primary" onClick={() => create("meeting")}>
          <Plus />
          New meeting
        </button>
        <button onClick={() => create("interview")}>New interview</button>
        {["Month", "Week", "Agenda"].map((v) => (
          <button key={v} aria-pressed={mode === v} onClick={() => setMode(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className="bar">
        <h2>
          {mode === "Month"
            ? fmt(first, { month: "long", year: "numeric" })
            : start + " – " + dates[n - 1]}
        </h2>
        <button onClick={() => setDate(data.calendarDay)}>Today</button>
        <button aria-label="Previous period" onClick={() => step(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Next period" onClick={() => step(1)}>
          <ChevronRight />
        </button>
        <input
          aria-label="Calendar date"
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) setDate(e.target.value);
          }}
        />
        <select
          aria-label="Event type"
          value={kind}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All event types</option>
          {types.map((k) => (
            <option key={k} value={k}>
              {labels[k]}
            </option>
          ))}
        </select>
      </div>
      <div className="legend">
        {types.map((k) => (
          <span className={k} key={k}>
            {labels[k]}
          </span>
        ))}
      </div>
      <p>
        Europe/Bucharest · Deadlines use their recorded date. Internal events do
        not send invitations.
      </p>
      {!data.bookingsAvailable && (
        <p className="coverage">Website bookings unavailable.</p>
      )}
      <div className={"workCalendar " + mode}>
        {entries.map(([key, events]) =>
          mode === "Agenda" && !events.length ? null : (
            <div
              key={key}
              className={
                "calendarDay " +
                (key === data.calendarDay ? "today " : "") +
                (mode === "Month" && key.slice(0, 7) !== date.slice(0, 7)
                  ? "outside"
                  : "")
              }
            >
              <button
                className="dayLabel"
                onClick={() => {
                  setDate(key);
                  setMode("Agenda");
                }}
              >
                {fmt(key, { weekday: "short", day: "numeric", month: "short" })}
              </button>
              {events.map((r) => (
                <Entry key={r.id} r={r} compact={mode !== "Agenda"} />
              ))}
            </div>
          ),
        )}
      </div>
      {!entries.some(([, rows]) => rows.length) && (
        <p>No events in this period.</p>
      )}
    </>
  );
}

function Records({ kind }) {
  const { data, create, show } = useWork();
  const isTask = kind === "task";
  const [tab, setTab] = useState("All Tasks"),
    [search, find] = useState(""),
    [status, setStatus] = useState(""),
    [priority, setPriority] = useState(""),
    [sort, order] = useState(isTask ? "Deadline" : "Newest");
  const tabs = [
    "My Tasks",
    "All Tasks",
    "Today’s Tasks",
    "Upcoming Tasks",
    "Overdue Tasks",
    "Completed Tasks",
  ];
  const list = all(data.records)
    .filter((r) => r.kind === kind || (isTask && r.kind === "follow"))
    .filter((r) => {
      if (status && status !== r.status) return false;
      if (priority && priority !== r.priority) return false;
      if (
        ![
          title(r, data),
          r.category,
          r.owner,
          data.targets[r.link]?.name,
          data.users[r.assignee],
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())
      )
        return false;
      if (!isTask) return true;
      switch (tab) {
        case "My Tasks":
          return r.assignee === data.user;
        case "Today’s Tasks":
          return r.due === data.today && r.status !== "Completed";
        case "Upcoming Tasks":
          return r.due > data.today && r.status !== "Completed";
        case "Overdue Tasks":
          return r.due < data.today && r.status !== "Completed";
        case "Completed Tasks":
          return r.status === "Completed";
        default:
          return true;
      }
    })
    .sort((a, b) =>
      sort === "Deadline"
        ? byTime(a, b)
        : sort === "Priority"
          ? data.options.priority.indexOf(b.priority) -
            data.options.priority.indexOf(a.priority)
          : sort === "Title"
            ? title(a, data).localeCompare(title(b, data))
            : (b.created || 0) - (a.created || 0),
    );
  const statuses = isTask
    ? [...data.options.task, "CRM reminder"]
    : kind === "document"
      ? [...data.options.availability, "Private source · access disabled"]
      : data.options.interview;
  return (
    <>
      <div className="bar">
        <button className="primary" onClick={() => create(kind)}>
          <Plus />
          New {labels[kind].toLowerCase()}
        </button>
        <input
          type="search"
          aria-label="Search records"
          placeholder="Search records"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {isTask && (
          <select
            aria-label="Filter by priority"
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="">All priorities</option>
            {data.options.priority.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <select
          aria-label="Sort records"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {[
            ...(kind === "document" ? [] : ["Deadline"]),
            ...(isTask ? ["Priority"] : []),
            "Newest",
            "Title",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {isTask && (
        <div className="bar">
          {tabs.map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      {kind === "document" && (
        <p className="coverage">Metadata only · File access is disabled.</p>
      )}
      {kind === "interview" && (
        <p>Internal interviews · Europe/Bucharest · No invitations sent</p>
      )}
      <section>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Related record</th>
                <th>Status</th>
                {isTask ? (
                  <>
                    <th>Priority</th>
                    <th>Assigned to</th>
                    <th>Due</th>
                  </>
                ) : kind === "document" ? (
                  <>
                    <th>Category</th>
                    <th>Version</th>
                    <th>Expires · UTC</th>
                  </>
                ) : (
                  <>
                    <th>Scheduled</th>
                    <th>Duration</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} onClick={() => show(r)}>
                  <td>
                    <button>{r.title}</button>
                  </td>
                  <td>{data.targets[r.link]?.name || "—"}</td>
                  <td>{r.status}</td>
                  {isTask ? (
                    <>
                      <td>{r.priority || "—"}</td>
                      <td>{data.users[r.assignee] || r.owner || "—"}</td>
                      <td
                        className={
                          r.due < data.today && r.status !== "Completed"
                            ? "late"
                            : ""
                        }
                      >
                        {r.due}
                      </td>
                    </>
                  ) : kind === "document" ? (
                    <>
                      <td>{r.category}</td>
                      <td>{r.version || "—"}</td>
                      <td>{day(r.expires)}</td>
                    </>
                  ) : (
                    <>
                      <td>{r.calendar}</td>
                      <td>{r.duration} min</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && <p>No matching records.</p>}
      </section>
    </>
  );
}
export function WorkPage({ view }) {
  const { data, reload, error } = useWork();
  return (
    <div className="ats work">
      <div className="bar">
        <h1>{view}</h1>
        <button onClick={reload}>Refresh</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {data?.limited && (
        <p className="coverage">Some recruitment records are unavailable.</p>
      )}
      {!data ? (
        !error && "Loading…"
      ) : view === "Calendar" ? (
        <Calendar />
      ) : (
        <Records
          key={view}
          kind={
            { Tasks: "task", Documents: "document", Interviews: "interview" }[
              view
            ]
          }
        />
      )}
    </div>
  );
}
