import assert from "node:assert/strict";
import { copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

export async function testCrm({ tmp, db, page, call, csrf, submitted }) {
  const send = (op, fields = {}) => call("crm", { op, csrf, ...fields });
  const ok = async (op, fields = {}) => {
    const [status, data] = await send(op, fields);
    assert.equal(status, 200, op + " " + (data.code || status));
    return data;
  };
  const fail = async (op, fields, code) =>
    assert.deepEqual(await send(op, fields), [422, { code }]);
  const save = async (kind, fields, extra = {}) =>
    (await ok("save", { kind, fields, ...extra })).saved;
  const button = (name) => page.getByRole("button", { name, exact: true });
  const input = (k) => page.locator('.crm form [name="' + k + '"]');
  const date = (days) =>
    new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  assert.deepEqual(await call("crm", { op: "save", kind: "company" }), [
    403,
    { code: "CSRF_INVALID" },
  ]);
  const initial = await ok("list");
  assert.equal(Object.keys(initial.company).length, 0);
  const legacy = Object.values(initial.jobs).find((j) => !j.archived);
  assert.ok(legacy && !legacy.company_ref);
  const business = submitted.rows.filter(
    (r) =>
      r.type !== "TALENT_NETWORK" && r.details["Enquiry type"] !== "candidate",
  );
  assert.equal(business.length, 4);
  for (const r of business) {
    const source = await ok("source", { ref: r.ref });
    assert.equal(source.company.name, "Synthetic Ștefan");
    assert.equal(source.link, false);
    assert.ok(!JSON.stringify(source).includes("test@example.invalid"));
  }
  for (const r of submitted.rows.filter((r) => !business.includes(r)))
    await fail("source", { ref: r.ref }, "INVALID_SOURCE");
  const ref = business.find((r) => r.type === "HIRING_REQUEST").ref;
  await page.reload();
  await button("Inbox").click();
  await page.getByLabel("Category").selectOption("HIRING_REQUEST");
  await button(ref).click();
  page.once("dialog", (d) => d.accept());
  await button("Create Company").click();
  await page.getByText("Company created.").waitFor();
  await page.keyboard.press("Escape");
  const company = Object.keys((await ok("list")).company)[0];
  await fail(
    "save",
    { kind: "company", ref, confirmed: true },
    "ALREADY_LINKED",
  );
  const another = business.find((r) => r.type === "GENERAL_CONTACT").ref;
  const link = { kind: "company", id: company, ref: another, revision: 1 };
  await fail("linkSource", link, "CONFIRM_REQUIRED");
  await ok("linkSource", { ...link, confirmed: true });
  await fail("linkSource", { ...link, confirmed: true }, "STALE");
  await button("Companies").click();
  await button("Synthetic Ștefan").click();
  await button("Edit").click();
  await input("industry").fill("Telecom");
  await input("website").fill("https://synthetic.invalid");
  await input("relationship").selectOption("Active Client");
  await input("owner").fill("Team A");
  await button("Save company").click();
  await page
    .getByText("Telecom", { exact: true })
    .last()
    .waitFor({ state: "attached" });
  await fail(
    "save",
    {
      kind: "company",
      fields: {
        name: "Other",
        website: "https://www.synthetic.invalid/path",
        relationship: "Partner",
      },
    },
    "DUPLICATE",
  );
  await fail(
    "save",
    {
      kind: "company",
      fields: { name: "Synthetic Ștefan", relationship: "Partner" },
    },
    "SIMILAR_NAME",
  );
  await button("Synthetic Ștefan").click();
  await button("New contact").click();
  await input("name").fill("Synthetic Buyer");
  await input("email").fill("buyer@example.invalid");
  await input("source").fill("Manual");
  await input("purpose").fill("Recruitment discussion");
  await input("role").selectOption("HR");
  await input("primary").check();
  await input("retainThrough").fill(date(12));
  await button("Save contact").click();
  await page.getByText("Changes saved.").waitFor();
  const contact = Object.keys((await ok("list")).contact)[0];
  const base = {
    company,
    name: "Synthetic Buyer",
    email: "BUYER@example.invalid",
    source: "Manual",
    purpose: "Discussion",
    role: "HR",
    retainThrough: date(12),
  };
  await fail("save", { kind: "contact", fields: base }, "DUPLICATE");
  await fail(
    "save",
    { kind: "contact", fields: { ...base, email: "", primary: true } },
    "PRIMARY_EXISTS",
  );
  await fail(
    "save",
    { kind: "contact", fields: { ...base, purpose: "" } },
    "INVALID_FIELDS",
  );
  const extra = await save("contact", {
    ...base,
    email: "",
    optOut: true,
    follow: date(-1),
  });
  assert.equal((await ok("list")).contact[extra].follow, "");
  const activity = {
    kind: "contact",
    id: contact,
    revision: 1,
    fields: { activity: "Call", body: "Synthetic activity" },
  };
  await ok("activity", activity);
  await fail("activity", activity, "STALE");
  assert.equal(
    (await ok("timeline", activity)).activities[0].actor,
    "test@example.invalid",
  );
  assert.equal((await ok("list")).contact[contact].last, date(0));
  await fail(
    "save",
    {
      kind: "contact",
      id: extra,
      revision: 1,
      fields: { ...base, email: "", optOut: false },
    },
    "CONFIRM_REQUIRED",
  );
  const deal = {
    company,
    contact,
    name: "Network search",
    stage: "New Lead",
    service: "Networking",
    estimate: "1500.40",
    currency: "EUR",
    follow: date(-1),
    owner: "Team A",
    priority: "High",
  };
  await fail("save", { kind: "opportunity", fields: deal }, "CONFIRM_REQUIRED");
  const first = await save("opportunity", deal, { confirmed: true, ref });
  const second = await save(
    "opportunity",
    {
      ...deal,
      name: "Cloud search",
      estimate: "123",
      currency: "RON",
      follow: date(2),
    },
    { confirmed: true },
  );
  await fail(
    "save",
    { kind: "opportunity", fields: deal, ref, confirmed: true },
    "ALREADY_LINKED",
  );
  const metrics = await ok("metrics");
  assert.deepEqual(metrics.amounts, { EUR: 150040, RON: 12300 });
  assert.equal(metrics.counts.Overdue, 1);
  assert.equal(metrics.counts.Upcoming, 1);
  assert.equal(metrics.counts["Active clients"], 1);
  await button("Sales Pipeline").click();
  await page.locator(".appCard").nth(1).waitFor();
  await page.getByLabel("Filter by company").selectOption(company);
  await page
    .locator(".appCard")
    .filter({ hasText: "Network search" })
    .dragTo(page.locator(".board section").nth(1));
  await page.locator(".board section").nth(1).locator(".appCard").waitFor();
  const decision = {
    kind: "opportunity",
    id: first,
    fields: { stage: "Won", reason: "Approved" },
  };
  await fail("move", { ...decision, revision: 1 }, "STALE");
  await fail("move", { ...decision, revision: 2 }, "DECISION_REQUIRED");
  page.once("dialog", (prompt) => {
    page.once("dialog", (confirm) => confirm.accept());
    return prompt.accept("Approved");
  });
  await page.getByLabel("Move Network search").selectOption("Won");
  await page.locator(".board section").nth(6).locator(".appCard").waitFor();
  const timeline = await ok("timeline", decision);
  assert.deepEqual(
    timeline.history.map((e) => e.stage),
    ["Won", "Contacted", "New Lead"],
  );
  assert.deepEqual((await ok("metrics")).amounts, { RON: 12300 });
  const state = await ok("list");
  assert.equal(state.company[company].relationship, "Active Client");
  assert.equal(state.opportunity[second].stage, "New Lead");
  assert.ok(!JSON.stringify(state).includes("ats@example.invalid"));
  await ok("linkJob", {
    kind: "company",
    id: company,
    revision: state.company[company].revision,
    confirmed: true,
    fields: { job: legacy.id },
    jobRevision: legacy.revision,
  });
  await ok("createJob", {
    kind: "opportunity",
    id: first,
    revision: 3,
    confirmed: true,
    fields: { title: "Network consultant", status: "Open" },
  });
  const jobs = (await ok("list")).jobs;
  assert.equal(jobs[legacy.id].company, legacy.company);
  assert.equal(jobs[legacy.id].company_ref, company);
  assert.ok(
    Object.values(jobs).some(
      (j) => j.opportunity === first && j.company_ref === company,
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByLabel("Toggle navigation").click();
  await button("Sales Pipeline").click();
  await page.getByLabel("Move Cloud search").selectOption("Proposal Sent");
  await page.getByText("Changes saved.").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.reload();
  await page
    .locator(".crmMetrics")
    .getByText("Estimated open pipeline", { exact: false })
    .waitFor();
  assert.equal((await ok("list")).opportunity[second].stage, "Proposal Sent");
  const final = await ok("list");
  const stageChange = {
    kind: "opportunity",
    id: second,
    revision: final.opportunity[second].revision,
    confirmed: true,
  };
  await ok("move", {
    ...stageChange,
    fields: { stage: "Lost", reason: "Budget" },
  });
  assert.equal((await ok("metrics")).counts.Lost, 1);
  await save(
    "contact",
    { ...base, email: "buyer@example.invalid", optOut: true },
    { id: contact, revision: 2 },
  );
  assert.equal((await ok("list")).opportunity[second].follow, "");
  await ok("erase", {
    kind: "contact",
    id: contact,
    revision: 3,
    confirmed: true,
  });
  const after = await ok("list");
  assert.equal(after.opportunity[first].contact, null);
  assert.equal(after.opportunity[second].follow, "");
  assert.equal(
    db
      .prepare("SELECT count(*) n FROM crm_activities WHERE contact=?")
      .get(contact).n,
    0,
  );
  db.prepare("UPDATE crm_contacts SET expires=1 WHERE id=?").run(extra);
  const site = tmp + "/staging.ctrl-up.ro";
  copyFileSync(
    "public/api/admin/crm-schema.php",
    site + "/public_html/api/admin/crm-schema.php",
  );
  execFileSync("php", ["server/purge-ats.php", site]);
  assert.equal(db.prepare("SELECT count(*) n FROM crm_contacts").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM crm_migrations").get().n, 1);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  await ok("archive", {
    kind: "company",
    id: company,
    revision: after.company[company].revision,
    confirmed: true,
  });
  assert.equal((await ok("metrics")).counts["Active clients"], 0);
  await page.setViewportSize({ width: 1280, height: 850 });
  for (let i = 0; i < 16; i++)
    await save("company", {
      name: "Client " + i,
      relationship: "Prospect",
      city: "Cluj",
      industry: "Finance",
    });
  await page.reload();
  await button("Companies").click();
  await page.getByLabel("Filter by Industry").selectOption("Finance");
  await button("Next").click();
  assert.equal(await page.locator("tbody tr").count(), 1);
  await page.getByLabel("Search CRM").fill("Client 10");
  await button("Client 10").click();
  await button("Add activity").click();
  await input("activity").selectOption("Meeting");
  await input("body").fill("Synthetic company meeting");
  await button("Log activity").click();
  await page.getByText("Changes saved.").waitFor();
  const candidate = (
    await call("ats", {
      csrf,
      op: "candidate",
      fields: {
        name: "Erase test",
        basisRecord: "Synthetic",
        retainThrough: date(2),
      },
    })
  )[1].saved;
  assert.ok(candidate);
  const beforeErase = (await ok("metrics")).counts;
  assert.equal(
    (
      await call("ats", {
        csrf,
        op: "erase",
        kind: "candidate",
        id: candidate,
        revision: 1,
        confirmed: true,
      })
    )[0],
    200,
  );
  assert.deepEqual((await ok("metrics")).counts, beforeErase);
  assert.equal((await ok("list")).opportunity[second].stage, "Lost");
  console.log(
    "PASS CRM conversion, deduplication, contacts, activities, independent sales stages, estimates, ATS links, retention and mobile",
  );
}
