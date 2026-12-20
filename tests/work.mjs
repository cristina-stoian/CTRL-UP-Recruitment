import assert from "node:assert/strict";
import { copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
export async function testWork({ page, call, csrf, db, tmp, bookings }) {
  const date = (n) =>
    new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
  async function ok(action, op, payload = {}) {
    const [status, data] = await call(action, { csrf, op, ...payload });
    assert.equal(status, 200, action + " " + op + " " + (data.code || status));
    return data;
  }
  const work = (op, p) => ok("work", op, p);
  const save = (kind, fields, id, revision) =>
    work("save", { kind, fields, id, revision });
  const detail = async (id) => (await work("detail", { id })).record;
  assert.deepEqual(await call("work", { op: "save" }), [
    403,
    { code: "CSRF_INVALID" },
  ]);
  const candidate = (
    await ok("ats", "candidate", {
      fields: {
        name: "QA Applicant",
        retainThrough: date(30),
        basisRecord: "Synthetic approval",
      },
    })
  ).saved;
  const job = (
    await ok("ats", "job", {
      fields: { title: "QA role", company: "Test Co", status: "Open" },
    })
  ).saved;
  const application = (
    await ok("ats", "application", {
      fields: { candidate, job, stage: "New", applied: date(0) },
    })
  ).saved;
  const company = (
    await ok("crm", "save", {
      kind: "company",
      fields: { name: "Test QA Co", relationship: "Prospect", follow: date(1) },
    })
  ).saved;
  const initial = await work("list");
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM work_migrations").get().n,
    1,
  );
  db.exec("UPDATE sessions SET seen=seen-60");
  const seen = db.prepare(
    "SELECT seen FROM sessions ORDER BY seen DESC LIMIT 1",
  );
  const before = seen.get().seen;
  await work("poll");
  assert.equal(seen.get().seen, before);
  assert.equal(
    Object.values(initial.records).filter(
      (r) => r.link === "company:" + company && r.kind === "follow",
    ).length,
    1,
  );
  const booking = Object.values(initial.records).find(
    (r) => r.kind === "booking",
  );
  assert.equal(booking.status, "confirmed");
  assert.ok(!JSON.stringify(booking).includes("B1"));
  bookings.exec("UPDATE bookings SET state='cancelled', start=start+3600");
  assert.equal((await work("poll")).records[booking.id].status, "cancelled");
  bookings.exec("UPDATE bookings SET state='confirmed', start=start-3600");
  const task = {
    title: "QA deadline",
    description: "Review",
    category: "General",
    priority: "High",
    assignee: initial.user,
    due: date(-1),
    link: "candidate:" + candidate,
    status: "To Do",
  };
  const result = await save("task", task),
    id = result.saved;
  assert.equal((await detail(id)).description, "Review");
  const alerts = result.notifications.filter((n) => n.id === id);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].reason, "Overdue task");
  await work("seen", { keys: [alerts[0].key] });
  assert.ok((await work("poll")).notifications.find((n) => n.id === id).read);
  const event = {
    local: date(2) + " 10:00",
    zone: "Europe/Bucharest",
    duration: 45,
    status: "Scheduled",
    location: "Room 1",
  };
  const interview = {
    ...event,
    link: "application:" + application,
    type: "Technical Interview",
    stage: "Panel",
    interviewer: "QA",
  };
  const i = (await save("interview", interview)).saved;
  interview.local = date(3) + " 11:00";
  interview.technical = "Human review";
  const moved = await save("interview", interview, i, 1);
  assert.equal(moved.records[i].status, "Rescheduled");
  assert.equal((await detail(i)).technical, interview.technical);
  assert.equal((await detail(i)).history.length, 2);
  const meeting = await save("meeting", {
    ...event,
    title: "QA meeting",
    link: "company:" + company,
  });
  for (const key of [i, meeting.saved, "follow:company:" + company])
    assert.ok(meeting.notifications.some((n) => n.id === key));
  const doc = {
    title: "QA assessment",
    category: "Interview Assessment",
    link: "interview:" + i,
    version: "1",
    availability: "Synthetic test record",
    retainThrough: date(10),
  };
  assert.deepEqual(
    await call("work", {
      csrf,
      op: "save",
      kind: "document",
      fields: { ...doc, path: "test.pdf" },
    }),
    [422, { code: "METADATA_ONLY" }],
  );
  const documentId = (await save("document", doc)).saved;
  assert.equal((await detail(documentId)).version, "1");
  assert.equal((await detail(documentId)).uploader, initial.user);
  await page.reload();
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Candidates").click();
  await page.getByLabel("Search records").fill("QA Applicant");
  await button("QA Applicant").click();
  await page.locator(".relatedWork summary").click();
  await page
    .locator(".relatedWork")
    .getByText(/Technical Interview/)
    .waitFor();
  await button("Add task").click();
  await page.locator(".work dialog [name=title]").fill("Review QA");
  await button("Save task").click();
  await page.locator(".work dialog").waitFor({ state: "detached" });
  await page.keyboard.press("Escape");
  const created = Object.values((await work("poll")).records).find(
    (r) => r.title === "Review QA",
  );
  assert.equal(created.link, "candidate:" + candidate);
  assert.equal(created.due, date(0));
  await save("task", { ...task, status: "Completed" }, created.id, 1);
  await button("Calendar").click();
  await page.locator(".Month .calendarDay").first().waitFor();
  assert.equal(await page.locator(".calendarDay").count(), 42);
  await button("Week").click();
  assert.equal(await page.locator(".calendarDay").count(), 7);
  await button("Agenda").click();
  await button("Today").click();
  await page.getByLabel("Event type").selectOption("interview");
  await page
    .locator(".workCalendar")
    .getByText(/Technical Interview/)
    .first()
    .click();
  await page.getByText("Human review", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Notifications ·/ }).click();
  await page
    .locator(".notices")
    .getByText(/Upcoming commercial meeting · QA meeting/)
    .click();
  await page.locator("dialog[open]").getByText("Room 1").waitFor();
  await page.keyboard.press("Escape");
  await button("Tasks").click();
  await button("Overdue Tasks").click();
  await page.getByText(task.title, { exact: true }).first().waitFor();
  await button("Documents").click();
  await page.getByText(doc.title, { exact: true }).first().click();
  assert.equal(
    await page.locator("dialog[open] a,dialog[open] input[type=file]").count(),
    0,
  );
  await page.keyboard.press("Escape");
  await button("Calendar").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Agenda").click();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  const read = await work("seen", {
    keys: meeting.notifications.map((n) => n.key),
  });
  assert.ok(read.notifications.every((n) => n.read));
  const done = await save("task", { ...task, status: "Completed" }, id, 1);
  assert.ok(done.records[id].completed);
  assert.ok(!done.notifications.some((n) => n.id === id));
  assert.deepEqual(
    await call("work", {
      csrf,
      op: "save",
      kind: "task",
      fields: task,
      id,
      revision: 1,
    }),
    [422, { code: "STALE" }],
  );
  const cancelled = await save(
    "interview",
    { ...interview, status: "Cancelled" },
    i,
    2,
  );
  assert.ok(!cancelled.notifications.some((n) => n.id === i));
  assert.equal(
    (await ok("ats", "list")).applications[application].stage,
    "New",
  );
  const site = tmp + "/staging.ctrl-up.ro";
  copyFileSync(
    "public/api/admin/work-schema.php",
    site + "/public_html/api/admin/work-schema.php",
  );
  db.prepare("UPDATE work_records SET expires=1 WHERE id=?").run(meeting.saved);
  db.prepare("UPDATE ats_candidates SET expires=1 WHERE id=?").run(candidate);
  execFileSync("php", ["server/purge-ats.php", site]);
  for (const key of [meeting.saved, id, i, documentId])
    assert.equal(
      db.prepare("SELECT id FROM work_records WHERE id=?").get(key),
      undefined,
    );
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  console.log(
    "PASS recruitment calendar, tasks, reminders, interviews, feedback, documents, notifications and expiry",
  );
}
