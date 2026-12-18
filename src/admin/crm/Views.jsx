import React, { useState } from "react";
import { GripVertical } from "lucide-react";
import {
  rows,
  closed,
  amount,
  totals,
  labels,
  available,
  optedOut,
} from "./model";

function Filters({ items, keys, filter, set }) {
  return keys.map((k) => (
    <select
      key={k}
      aria-label={"Filter by " + labels[k]}
      value={filter[k] || ""}
      onChange={(e) => set({ ...filter, [k]: e.target.value })}
    >
      <option value="">{labels[k]} · All</option>
      {[...new Set(items.map((r) => r[k]).filter(Boolean))].sort().map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  ));
}
const matches = (r, f) => Object.entries(f).every(([k, v]) => !v || r[k] === v);

export function Listing({ kind, data, open }) {
  const [search, find] = useState(""),
    [filter, set] = useState({}),
    [archive, toggle] = useState(false),
    [sort, order] = useState("name"),
    [direction, reverse] = useState(1),
    [page, turn] = useState(1);
  const companies = kind === "company";
  const keys = companies
    ? ["relationship", "industry", "location", "owner"]
    : ["companyName", "role", "country", "owner"];
  const columns = companies
    ? ["name", "relationship", "industry", "location", "owner", "follow"]
    : ["name", "companyName", "role", "email", "owner", "follow"];
  const items = rows(data[kind])
    .filter((r) => available(data, r) !== archive)
    .map((r) => ({
      ...r,
      location: [r.city, r.country].filter(Boolean).join(", "),
      companyName: data.company[r.company]?.name,
    }));
  const list = items
    .filter(
      (r) =>
        matches(r, filter) &&
        Object.values(r).some(
          (v) =>
            typeof v === "string" &&
            v.toLowerCase().includes(search.toLowerCase()),
        ),
    )
    .sort((a, b) => direction * a[sort].localeCompare(b[sort]));
  const last = Math.max(1, Math.ceil(list.length / 15)),
    current = Math.min(last, page);
  return (
    <>
      <div className="bar">
        <input
          type="search"
          aria-label="Search CRM"
          placeholder="Search records"
          value={search}
          onChange={(e) => {
            find(e.target.value);
            turn(1);
          }}
        />
        <Filters
          items={items}
          keys={keys}
          filter={filter}
          set={(f) => {
            set(f);
            turn(1);
          }}
        />
        <label>
          <input
            type="checkbox"
            checked={archive}
            onChange={() => {
              toggle(!archive);
              set({});
              turn(1);
            }}
          />{" "}
          Archived companies
        </label>
      </div>
      <section>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {columns.map((k) => (
                  <th key={k}>
                    <button
                      onClick={() => {
                        order(k);
                        reverse(k === sort ? -direction : 1);
                        turn(1);
                      }}
                    >
                      {labels[k]}{" "}
                      {sort === k ? (direction === 1 ? "↑" : "↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice((current - 1) * 15, current * 15).map((r) => (
                <tr key={r.id} onClick={() => open(kind, r)}>
                  {columns.map((k) => (
                    <td key={k}>
                      {k === "name" ? (
                        <button>
                          {r.name}
                          {r.optOut
                            ? " · Opted out"
                            : r.is_primary
                              ? " · Primary"
                              : ""}
                        </button>
                      ) : (
                        r[k] || "—"
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && <p>No matching records.</p>}
        <footer>
          {list.length} records
          <button disabled={current === 1} onClick={() => turn(current - 1)}>
            Previous
          </button>
          {current} / {last}
          <button disabled={current === last} onClick={() => turn(current + 1)}>
            Next
          </button>
        </footer>
      </section>
    </>
  );
}

export function Board({ data, open, write, busy }) {
  const [filter, set] = useState({}),
    [drag, grab] = useState(""),
    [target, hover] = useState("");
  const items = rows(data.opportunity).filter((r) => available(data, r));
  const cards = items.filter((r) => matches(r, filter));
  const sum = {};
  for (const r of cards)
    if (!closed(r.stage) && r.estimate !== "")
      sum[r.currency] =
        (sum[r.currency] || 0) + Math.round(Number(r.estimate) * 100);
  function move(r, stage) {
    if (!r || stage === r.stage || busy) return;
    let reason = "";
    if (closed(stage)) {
      reason = prompt("Reason for " + stage);
      if (!reason?.trim() || !confirm("Mark " + r.name + " as " + stage + "?"))
        return;
    }
    write("move", {
      kind: "opportunity",
      id: r.id,
      revision: r.revision,
      fields: { stage, reason },
      confirmed: closed(stage),
    });
  }
  return (
    <>
      <div className="bar">
        <select
          aria-label="Filter by company"
          value={filter.company || ""}
          onChange={(e) => set({ ...filter, company: e.target.value })}
        >
          <option value="">All companies</option>
          {rows(data.company)
            .filter((c) => !c.archived)
            .map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <Filters
          keys={["owner", "priority", "service"]}
          items={items}
          filter={filter}
          set={set}
        />
      </div>
      <p>
        {cards.length} opportunities · Estimated open pipeline · {totals(sum)}
      </p>
      <div className="board" tabIndex={0} aria-label="Sales stages">
        {data.options.stage.map((stage) => {
          const group = cards.filter((r) => r.stage === stage);
          return (
            <section
              key={stage}
              className={drag && target === stage ? "dropTarget" : ""}
              onDragOver={(e) => {
                e.preventDefault();
                hover(stage);
              }}
              onDrop={(e) => {
                e.preventDefault();
                move(data.opportunity[drag], stage);
                grab("");
              }}
            >
              <h2>
                {stage}
                <span>{group.length}</span>
              </h2>
              {!group.length && <p>No opportunities</p>}
              {group.map((r) => (
                <div
                  className="appCard"
                  key={r.id}
                  draggable={!busy}
                  onDragStart={(e) => {
                    grab(r.id);
                    e.dataTransfer.setData("text/plain", r.id);
                  }}
                  onDragEnd={() => {
                    grab("");
                    hover("");
                  }}
                >
                  <button onClick={() => open("opportunity", r)}>
                    <GripVertical />
                    {r.name}
                  </button>
                  <b>{data.company[r.company].name}</b>
                  <p>{r.service}</p>
                  {r.estimate !== "" && (
                    <p>Estimate · {amount(r.estimate, r.currency)}</p>
                  )}
                  <small>
                    {[r.owner, r.priority].filter(Boolean).join(" · ")}
                  </small>
                  {optedOut(data, r) ? (
                    <p className="coverage">Contact opted out</p>
                  ) : (
                    !closed(stage) && (
                      <p className="next">
                        {r.nextAction}{" "}
                        {r.follow &&
                          (r.follow < data.today
                            ? "Overdue · "
                            : "Follow-up · ") + r.follow}
                      </p>
                    )
                  )}
                  <select
                    disabled={busy}
                    aria-label={"Move " + r.name}
                    value={stage}
                    onChange={(e) => move(r, e.target.value)}
                  >
                    {data.options.stage.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <section>
        <h2>Commercial follow-ups · UTC</h2>
        {!data.followups.length && <p>No scheduled follow-ups.</p>}
        {data.followups.map((f) => (
          <button
            className="follow"
            key={f.id}
            onClick={() => open(f.kind, data[f.kind][f.id])}
          >
            {f.date < data.today ? "Overdue" : "Upcoming"} · {f.date} · {f.kind}{" "}
            · {data[f.kind][f.id].name}
          </button>
        ))}
      </section>
    </>
  );
}
