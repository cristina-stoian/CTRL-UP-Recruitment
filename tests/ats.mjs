import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import {
  mkdirSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from "node:fs";

export async function testAts({ tmp, db, page, call, csrf, submitted }) {
  const send = (op, fields = {}) => call("ats", { csrf, op, ...fields });
  async function ok(op, fields = {}) {
    const [status, data] = await send(op, fields);
    assert.equal(status, 200, op + " " + (data.code || status));
    return data;
  }
  async function denied(op, fields, code) {
    assert.deepEqual(await send(op, fields), [422, { code }]);
  }
  const button = (text) =>
    page.getByRole("button", { name: text, exact: true });
  const input = (k) => page.locator('.atsForm [name="' + k + '"]');
  const now = Math.floor(Date.now() / 1000);
  const date = (offset) =>
    new Date((now + offset * 86400) * 1000).toISOString().slice(0, 10);
  const talent = submitted.rows.find((r) => r.type === "TALENT_NETWORK");
  const src = { type: talent.type, ref: talent.ref };
  assert.deepEqual(await call("ats", { op: "job" }), [
    403,
    { code: "CSRF_INVALID" },
  ]);
  await denied("import", { ...src }, "CONFIRM_REQUIRED");
  await denied("source", { ...src, type: "SHARED_CV" }, "SOURCE_RESTRICTED");
  await button("Inbox").click();
  await page.getByLabel("Category").selectOption("TALENT_NETWORK");
  await button(talent.ref).click();
  page.once("dialog", (d) => d.accept());
  await button("Create Candidate").click();
  await page.getByText("Candidate created.").waitFor();
  await page.keyboard.press("Escape");
  await denied("import", { ...src, confirmed: true }, "ALREADY_LINKED");
  const [imported] = Object.values((await ok("list")).candidates);
  assert.equal(imported.email, "test@example.invalid");
  const ref = "a".repeat(32);
  const folder = tmp + "/profiles/registration-" + ref;
  mkdirSync(folder, { recursive: true });
  const profile = {
    reference: ref,
    registrationConsent: true,
    fullName: "Synthetic",
    email: imported.email,
    registrationTimestamp: date(0),
    expiresAt: now + 60000,
    futureContactUntil: now + 45000,
    retentionConsent: {
      accepted: true,
      version: JSON.parse(readFileSync("src/privacy-terms.json")).version,
    },
  };
  const jooble = { ref, type: "JOOBLE", confirmed: true };
  writeFileSync(folder + "/profile.json", JSON.stringify(profile));
  await denied("import", jooble, "SOURCE_RESTRICTED");
  profile.futureContactConsent = true;
  writeFileSync(folder + "/profile.json", JSON.stringify(profile));
  assert.deepEqual((await ok("source", jooble)).matches, [imported.id]);
  await denied("import", jooble, "DUPLICATE");
  await denied(
    "link",
    { ...jooble, id: imported.id, revision: 1, confirmed: false },
    "CONFIRM_REQUIRED",
  );
  await ok("link", { ...jooble, id: imported.id, revision: 1 });
  assert.equal(
    (await ok("list")).candidates[imported.id].expires,
    profile.futureContactUntil,
  );
  profile.futureContactConsent = false;
  writeFileSync(folder + "/profile.json", JSON.stringify(profile));
  await denied(
    "detail",
    { kind: "candidate", id: imported.id },
    "NOT_AVAILABLE",
  );
  rmSync(tmp + "/profiles", { recursive: true });
  await button("Candidates").click();
  await button("New candidate").click();
  await input("name").fill("Test Engineer");
  await input("basisRecord").fill("Synthetic recruitment approval");
  await input("retainThrough").fill(date(14));
  await input("skills").fill("PHP");
  await input("specialization").fill("Infrastructure");
  await input("location").fill("Cluj");
  await input("email").fill("ats@example.invalid");
  await input("note").fill("Private note");
  await button("Save candidate").click();
  await button("Test Engineer").click();
  await page.getByText("Private note", { exact: false }).waitFor();
  await button("Edit").click();
  await input("role").fill("Platform Lead");
  await button("Save candidate").click();
  await page.getByText("Platform Lead").waitFor();
  const candidate = Object.values((await ok("list")).candidates)[0].id;
  const base = {
    name: "Synthetic",
    retainThrough: date(14),
    basisRecord: "Synthetic approval",
  };
  await denied(
    "candidate",
    { fields: { ...base, email: "ATS@example.invalid" } },
    "DUPLICATE",
  );
  await denied(
    "candidate",
    { fields: { ...base, retainThrough: date(-1) } },
    "RETENTION_REQUIRED",
  );
  for (let i = 0; i < 15; i++)
    await ok("candidate", {
      fields: { ...base, name: "Person " + i, location: "Bucharest" },
    });
  await button("Refresh").click();
  await button("Next").click();
  await button("Test Engineer").waitFor();
  await page.getByLabel("Search records").fill("infrastructure");
  await page.getByLabel("Location", { exact: true }).selectOption("Cluj");
  assert.equal(await page.locator("tbody tr").count(), 1);
  await page.getByLabel("Search records").fill("PHP");
  await button("Test Engineer").waitFor();
  await button("Job Orders").click();
  await button("New job order").click();
  await input("title").fill("Cloud engineer");
  await input("company").fill("Synthetic Company");
  await input("status").selectOption("Open");
  await button("Save job order").click();
  await button("Cloud engineer").click();
  await button("Edit").click();
  await input("priority").selectOption("High");
  await button("Save job order").click();
  await page.locator("td").getByText("High").waitFor();
  const job = Object.keys((await ok("list")).jobs)[0];
  const job2 = (
    await ok("job", {
      fields: { title: "Second role", company: "Synthetic", status: "Open" },
    })
  ).saved;
  const fields = {
    candidate,
    job,
    stage: "New",
    applied: date(0),
    recruiter: "Team A",
    nextAction: "Review profile",
  };
  await button("Recruitment Pipeline").click();
  await button("New application").click();
  await input("candidate").selectOption(candidate);
  await input("job").selectOption(job);
  await input("recruiter").fill(fields.recruiter);
  await input("nextAction").fill(fields.nextAction);
  await button("Save application").click();
  await page.locator(".appCard").waitFor();
  const first = Object.keys((await ok("list")).applications)[0];
  await denied("application", { fields }, "DUPLICATE_APPLICATION");
  const second = (
    await ok("application", {
      fields: { ...fields, job: job2, stage: "Offer" },
    })
  ).saved;
  await denied(
    "move",
    { id: first, revision: 1, fields: { stage: "Rejected" } },
    "REASON_REQUIRED",
  );
  await button("Refresh").click();
  await page.locator(".appCard").nth(1).waitFor();
  const move = page.getByLabel("Move Test Engineer for Cloud engineer");
  await page
    .locator(".appCard")
    .filter({ hasText: "Cloud engineer" })
    .dragTo(page.locator(".board section").nth(1));
  await page.locator(".board section").nth(1).locator(".appCard").waitFor();
  assert.equal((await ok("list")).applications[first].stage, "Screening");
  await move.selectOption("Interview");
  await page.getByText("Changes saved.").waitFor();
  await page.reload();
  await page.locator(".atsMetrics:not(.crmMetrics) .totals").waitFor();
  assert.deepEqual(
    await page
      .locator(".atsMetrics:not(.crmMetrics) .totals strong")
      .allTextContents(),
    ["16", "2", "2", "1", "1", "0"],
  );
  const detail = await ok("detail", { kind: "application", id: first });
  assert.deepEqual(
    detail.history.map((h) => h.stage),
    ["Interview", "Screening", "New"],
  );
  assert.equal(detail.history[0].actor, "test@example.invalid");
  await denied(
    "move",
    { id: first, revision: 1, fields: { stage: "Offer" } },
    "STALE",
  );
  assert.equal((await ok("list")).applications[second].stage, "Offer");
  await button("Recruitment Pipeline").click();
  await page.getByLabel("Filter by job").selectOption(job);
  await move.waitFor();
  assert.equal(await page.locator(".appCard").count(), 1);
  await page.getByLabel("Filter by job").selectOption("");
  await page.getByLabel("Filter by recruiter").selectOption("Team A");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByLabel("Toggle navigation").click();
  await button("Recruitment Pipeline").click();
  await move.selectOption("Hired");
  await page.getByText("Changes saved.").waitFor();
  assert.equal((await ok("metrics")).metrics.Placements, 1);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".appCard button").first().click();
  await page.getByText("Stage history").waitFor();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 850 });
  await ok("move", {
    id: second,
    revision: 1,
    fields: { stage: "Rejected", reason: "Synthetic reason" },
  });
  await ok("move", {
    id: second,
    revision: 2,
    fields: { stage: "Withdrawn", reason: "Synthetic withdrawal" },
  });
  const history = (await ok("detail", { kind: "application", id: second }))
    .history;
  assert.deepEqual(
    history.map((h) => h.reason),
    ["Synthetic withdrawal", "Synthetic reason", ""],
  );
  assert.equal(
    (await ok("detail", { kind: "candidate", id: candidate })).timeline.filter(
      (e) => e.event.includes(" · "),
    ).length,
    7,
  );
  const archived = await ok("archive", {
    kind: "job",
    id: job2,
    revision: 1,
    confirmed: true,
  });
  assert.equal(archived.jobs[job2].archived, 1);
  await ok("archive", {
    kind: "candidate",
    id: candidate,
    revision: 2,
    confirmed: true,
  });
  assert.equal((await ok("metrics")).metrics.Placements, 0);
  db.prepare("UPDATE ats_candidates SET expires=1 WHERE id=?").run(candidate);
  const site = tmp + "/staging.ctrl-up.ro";
  mkdirSync(site + "/public_html/api/admin", { recursive: true });
  copyFileSync(
    "public/api/admin/ats-schema.php",
    site + "/public_html/api/admin/ats-schema.php",
  );
  writeFileSync(
    site + "/ctrlup-config.php",
    "<?php return ['data_dir'=>dirname(__DIR__)];",
  );
  assert.match(
    execFileSync("php", ["server/purge-ats.php", site]).toString(),
    /removed: 1/,
  );
  const retained = await ok("list");
  assert.equal(retained.candidates[candidate], undefined);
  assert.equal(retained.applications[first], undefined);
  for (const table of ["ats_history", "ats_notes", "ats_applications"])
    assert.equal(db.prepare("SELECT count(*) n FROM " + table).get().n, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM ats_migrations").get().n, 1);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  console.log(
    "PASS ATS source permissions, editing, search, pagination, application history, metrics, retention and mobile",
  );
}
