import React, { useState } from "react";
import { kinds, values, labels, name } from "./model";
export function Listing({ kind, data, open }) {
  const candidate = kind === "candidate";
  const [filter, set] = useState({}),
    [page, turn] = useState(1);
  const keys = candidate
    ? ["seniority", "location", "availability", "work"]
    : ["status", "priority", "recruiter", "location"];
  const columns = candidate
    ? ["name", "role", "location", "seniority", "availability", "work"]
    : ["title", "company", "status", "priority", "recruiter", "location"];
  const all = values(data[kind + "s"]).filter(
    (r) => !!r.archived === !!filter.archived,
  );
  const sort = filter.sort || columns[0];
  const rows = all
    .filter(
      (r) =>
        keys.every((k) => !filter[k] || r[k] === filter[k]) &&
        (candidate
          ? [
              "name",
              "email",
              "skills",
              "additionalSkills",
              "specialization",
              "role",
            ]
          : columns.concat("skills")
        ).some((k) =>
          r[k]
            .toLowerCase()
            .includes((filter.search || "").trim().toLowerCase()),
        ),
    )
    .sort(
      (a, b) =>
        (a[sort].localeCompare(b[sort]) || a.id.localeCompare(b.id)) *
        (filter.reverse ? -1 : 1),
    );
  const pages = Math.max(1, Math.ceil(rows.length / 15)),
    current = Math.min(page, pages);
  function change(k, v) {
    set({ ...filter, [k]: v });
    turn(1);
  }
  return (
    <>
      <div className="bar">
        <input
          type="search"
          aria-label="Search records"
          placeholder={
            candidate
              ? "Name, email, skills or specialty"
              : "Title, company or skills"
          }
          onChange={(e) => change("search", e.target.value)}
        />
        {keys.map((k) => (
          <select
            key={k}
            aria-label={labels[k]}
            value={filter[k] || ""}
            onChange={(e) => change(k, e.target.value)}
          >
            <option value="">{labels[k]} · All</option>
            {[...new Set(all.map((r) => r[k]).filter(Boolean))]
              .sort()
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
        ))}
        <label>
          <input
            type="checkbox"
            checked={!!filter.archived}
            onChange={(e) => {
              set({ archived: e.target.checked, search: filter.search });
              turn(1);
            }}
          />{" "}
          Archived
        </label>
      </div>
      <section>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {columns.map((k) => (
                  <th
                    key={k}
                    aria-sort={
                      sort === k
                        ? filter.reverse
                          ? "descending"
                          : "ascending"
                        : "none"
                    }
                  >
                    <button
                      onClick={() => {
                        set({
                          ...filter,
                          sort: k,
                          reverse: k === sort && !filter.reverse,
                        });
                        turn(1);
                      }}
                    >
                      {labels[k]} {sort === k && (filter.reverse ? "↓" : "↑")}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice((current - 1) * 15, current * 15).map((r) => (
                <tr key={r.id} onClick={() => open(kind, r.id)}>
                  {columns.map((k, i) => (
                    <td key={k}>
                      {i === 0 ? (
                        <button>{candidate ? name(r) : r.title}</button>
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
        {!rows.length && <p>No matching {kinds[kind]} records.</p>}
        <footer>
          {rows.length} records{" "}
          <button disabled={current === 1} onClick={() => turn(current - 1)}>
            Previous
          </button>
          {current} / {pages}
          <button
            disabled={current === pages}
            onClick={() => turn(current + 1)}
          >
            Next
          </button>
        </footer>
      </section>
    </>
  );
}
