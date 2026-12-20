import { testWork } from "./work.mjs";
import { testCrm } from "./crm.mjs";
import { testAts } from "./ats.mjs";
import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

const tmp = mkdtempSync(tmpdir() + "/ops-");
const password = randomBytes(16).toString("hex"),
  email = "test@example.invalid";
const origin = "http://127.0.0.1:18947";
writeFileSync(
  tmp + "/config.php",
  `<?php require_once '${process.cwd()}/dist/api/privacy-settings.php'; return ['allowed_origins'=>['${origin}'],'candidate_privacy_approved'=>true,
  'privacy_policy'=>['approved_version'=>privacy_terms()['version'],'effective_date'=>'2025-01-01',
    'controller'=>'test','address'=>'test','hosting'=>'test','transfers'=>'test','provider_retention'=>'test'],
  'operations_staging'=>true,'hash_salt'=>str_repeat('x',40),'candidate_data_dir'=>__DIR__.'/profiles','data_dir'=>__DIR__];`,
);
writeFileSync(
  tmp + "/router.php",
  `<?php
if ($_SERVER['REQUEST_URI']!=='/api/admin/index.php') return false;
$_SERVER['HTTPS']='on';
$_SERVER['SERVER_NAME']=$_SERVER['HTTP_HOST']='staging.ctrl-up.ro';
if ($_SERVER['HTTP_ORIGIN']==='${origin}') $_SERVER['HTTP_ORIGIN']='https://staging.ctrl-up.ro';
require $_SERVER['DOCUMENT_ROOT'].'/api/admin/index.php';`,
);
const provision = [
  "-d",
  "disable_functions=system",
  "server/provision-admin.php",
  tmp + "/config.php",
  email,
];
execFileSync("php", provision, { input: password + "\n" });
assert.throws(() =>
  execFileSync("php", provision, {
    input: randomBytes(16).toString("hex") + "\n",
    stdio: ["pipe", "ignore", "ignore"],
  }),
);
const db = new DatabaseSync(tmp + "/operations-staging.sqlite");
const server = spawn(
  "php",
  ["-S", "127.0.0.1:18947", "-t", "dist", tmp + "/router.php"],
  {
    env: {
      ...process.env,
      CTRLUP_CONFIG_PATH: tmp + "/config.php",
      CTRLUP_CANDIDATE_DATA_DIR: tmp + "/profiles",
    },
  },
);
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  await wait(100);
  assert.equal(server.exitCode, null);
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(origin + "/")
      ? r.continue()
      : r.abort(),
  );
  const call = (action, fields = {}) =>
    page.evaluate(
      async (body) => {
        const r = await fetch("/api/admin/index.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (r.status === 401 || r.headers.has("www-authenticate"))
          throw new Error("Unexpected Basic Auth challenge");
        return [r.status, await r.json()];
      },
      { action, ...fields },
    );
  await page.goto(origin + "/admin/");
  assert.equal((await call("ats", { op: "list" }))[0], 403);
  assert.equal((await call("crm", { op: "list" }))[0], 403);
  assert.equal((await call("work", { op: "list" }))[0], 403);
  const signedOut = [200, { authenticated: false, expired: false }];
  assert.deepEqual(await call("session"), signedOut);
  assert.deepEqual(await call("read"), [403, { code: "AUTH_REQUIRED" }]);
  assert.deepEqual(await call("logout"), [403, { code: "AUTH_REQUIRED" }]);
  assert.deepEqual(await call("login", { email, password: "wrong" }), [
    403,
    { code: "INVALID_CREDENTIALS" },
  ]);
  assert.equal(
    await page
      .locator(".brand span")
      .evaluate((el) => getComputedStyle(el).marginLeft),
    "5px",
  );
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText("Check your email and password.").waitFor();
  const login = async () => {
    const [status, user] = await call("login", { email, password });
    assert.equal(status, 200);
    assert.equal(user.authenticated, true);
    return user.csrf;
  };
  let csrf = await login();
  const filters = {
    csrf,
    from: "",
    to: "",
    page: 1,
    category: "",
    ascending: false,
    search: "",
  };
  const read = async (overrides) =>
    (await call("read", { ...filters, ...overrides }))[1];
  assert.equal((await call("session"))[1].authenticated, true);
  assert.deepEqual(await call("read"), [403, { code: "CSRF_INVALID" }]);
  assert.deepEqual(await call("logout"), [403, { code: "CSRF_INVALID" }]);
  assert.equal((await read()).count, 0);
  assert.equal((await read()).unavailable.length, 5);
  const receipts = new Map();
  for (const [route, type] of Object.entries({
    contact: "GENERAL_CONTACT",
    "contact.html?type=candidate": "GENERAL_CONTACT",
    "talent-network": "TALENT_NETWORK",
    "hiring-request": "HIRING_REQUEST",
    "request-proposal": "COMMERCIAL_PROPOSAL",
    partnership: "RECRUITMENT_PARTNERSHIP",
  })) {
    await page.goto(
      origin + "/" + (route.includes("?") ? route : route + ".html"),
    );
    if (route === "contact") await page.getByText("Reject optional").click();
    const form = page.locator("form.contact-form, .recruitment-page form");
    await form.waitFor();
    const steps = route === "talent-network" ? 4 : 1;
    for (let step = 1; step <= steps; step++) {
      for (const field of await form.locator(":required:visible").all()) {
        const kind = await field.evaluate((el) => el.type);
        if (kind === "checkbox") await field.check();
        else if (kind === "select-one") await field.selectOption({ index: 1 });
        else
          await field.fill(
            {
              email,
              number: "3",
              url: "https://example.invalid",
              tel: "0123456789",
            }[kind] || "Synthetic Ștefan",
          );
      }
      const response =
        step === steps &&
        page.waitForResponse((r) => r.url().endsWith("/api/enquiries.php"));
      await form.locator(".btn-primary").click();
      if (response) {
        const result = await response;
        assert.equal(result.status(), 201, route);
        receipts.set((await result.json()).reference, type);
      }
    }
  }
  assert.equal(receipts.size, 6);
  await page.goto(origin + "/admin/");
  const submitted = await read();
  assert.equal(submitted.count, 6);
  assert.equal(submitted.business, 4);
  assert.equal(submitted.fresh, 1);
  assert.equal((await read({ search: "ștefan" })).count, 6);
  for (const row of submitted.rows) {
    assert.equal(receipts.get(row.ref), row.type);
    assert.ok(Object.values(row.details).includes("Synthetic Ștefan"));
    assert.equal(row.document, undefined);
  }
  await testAts({ tmp, db, page, call, csrf, submitted });
  await testCrm({ tmp, db, page, call, csrf, submitted });
  const source = new DatabaseSync(tmp + "/recruitment/talent.sqlite");
  const enquiries = new DatabaseSync(tmp + "/recruitment/enquiries.sqlite");
  for (const store of [source, enquiries])
    store.exec("UPDATE submissions SET expires=1");
  assert.equal((await read()).count, 0);
  assert.equal((await read()).unavailable.length, 3);
  for (let i = 0; i < 17; i++)
    source
      .prepare(
        "INSERT INTO submissions(reference,category,submitted,details,page) VALUES(?,'TALENT_NETWORK',?,?,'test')",
      )
      .run(
        "ref-" + i,
        new Date().toISOString(),
        JSON.stringify({ "Full name": "<img onerror=alert()> " + i }),
      );
  assert.equal((await read()).total, 17);
  assert.equal((await read({ page: 2 })).rows.length, 2);
  assert.equal((await read({ category: "BOOKING" })).count, 0);
  assert.equal((await read({ from: "2099-01-01" })).fresh, 0);
  assert.equal((await read({ search: "ref-16" })).count, 1);
  const now = Math.floor(Date.now() / 1000);
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  mkdirSync(tmp + "/profiles/registration-test", { recursive: true });
  writeFileSync(
    tmp + "/profiles/registration-test/profile.json",
    JSON.stringify({
      fullName: "Synthetic",
      registrationConsent: true,
      expiresAt: now + 3600,
      registrationTimestamp: yesterday,
      reference: "J1",
      cv: "private.pdf",
      assessmentExpiresAt: now - 60,
      selectedOpportunityTitle: "Expired opportunity",
    }),
  );
  writeFileSync(
    tmp + "/cv-consents.json",
    JSON.stringify([
      {
        status: "sent",
        reference: "C1",
        consent_version: "test",
        consented_at: yesterday,
        sharing_consent: { accepted: true },
        expires_at: now + 3600,
      },
      { sharing_consent: { accepted: false }, reference: "excluded" },
    ]),
  );
  mkdirSync(tmp + "/recruitment/booking-google");
  const bookings = new DatabaseSync(
    tmp + "/recruitment/booking-google/bookings.sqlite",
  );
  bookings.exec(
    "CREATE TABLE bookings(id,created,start,name,email,company,topic,state,expires)",
  );
  bookings
    .prepare(
      "INSERT INTO bookings VALUES('B1',?,?,'Test','','','','confirmed',?)",
    )
    .run(now - 86400, now + 3600, now + 86400);
  enquiries
    .prepare(
      "INSERT INTO submissions(reference,category,submitted,details,page) VALUES('E1','HIRING_REQUEST',?,'{}','test')",
    )
    .run(yesterday);
  enquiries
    .prepare(
      "INSERT INTO submissions(reference,category,submitted,details,page) VALUES('ref-0','TALENT_NETWORK',?,'{}','test')",
    )
    .run(new Date().toISOString());
  await testWork({ page, call, csrf, db, tmp, bookings });
  const summary = await read();
  assert.deepEqual(summary.unavailable, []);
  assert.equal((await read({ ascending: true })).rows[0].time, now - 86400);
  assert.equal((await read({ to: yesterday.slice(0, 10) })).count, 4);
  assert.equal(summary.total, 18);
  assert.equal(summary.count, 21);
  assert.equal(summary.business, 1);
  assert.equal(summary.meetings.length, 1);
  assert.equal((await read({ category: "SHARED_CV" })).count, 1);
  assert.equal(
    (await read({ category: "JOOBLE" })).rows[0].details.cv,
    undefined,
  );
  assert.equal(
    (await read({ category: "JOOBLE" })).rows[0].details
      .selectedOpportunityTitle,
    undefined,
  );
  writeFileSync(tmp + "/cv-consents.json", "invalid");
  assert.deepEqual((await read()).unavailable, ["Shared CVs"]);
  writeFileSync(tmp + "/cv-consents.json", "[]");
  assert.deepEqual((await read()).unavailable, []);
  db.exec("UPDATE users SET role='disabled'");
  assert.equal((await call("work", { op: "list", csrf }))[0], 403);
  assert.equal((await call("crm", { op: "list", csrf }))[0], 403);
  assert.equal((await call("ats", { op: "metrics", csrf }))[0], 403);
  assert.deepEqual(await call("read", filters), [403, { code: "FORBIDDEN" }]);
  db.exec("UPDATE users SET role='admin';UPDATE sessions SET seen=0");
  assert.deepEqual(await call("read", filters), [
    403,
    { code: "SESSION_EXPIRED" },
  ]);
  await login();
  db.exec("UPDATE sessions SET created=0");
  await page.reload();
  await page.getByText("Session expired. Sign in again.").waitFor();
  assert.deepEqual(await call("session"), signedOut);
  await login();
  for (const width of [1440, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(origin + "/admin/");
    await page.locator(".stats").waitFor();
    assert.deepEqual(await page.locator(".stats strong").allTextContents(), [
      "18",
      "18",
      "1",
      "20",
    ]);
    assert.equal(
      await page.evaluate(async () => {
        await document.fonts.ready;
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          document.fonts.check('14px "Inter Variable"') &&
          document.fonts.check('700 24px "Plus Jakarta Sans Variable"')
        );
      }),
      true,
    );
    if (width < 800) await page.getByLabel("Toggle navigation").click();
    assert.equal(
      await page
        .locator(".brand span")
        .evaluate((el) => getComputedStyle(el).marginLeft),
      "5px",
    );
    await page.getByRole("button", { name: "Inbox", exact: true }).click();
    await page.locator("td button").first().click();
    assert.equal(await page.locator("dialog img").count(), 0);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.keyboard.press("Escape");
    await page.goto(origin + "/candidates.html");

    await page.locator(".cv-promo button").click();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await page.locator(".cv-dialog").waitFor({ state: "hidden" });
  }
  await page.goto(origin + "/admin/");
  await page.locator("summary").click();
  await page.getByText("Sign out").click();
  await page.locator("input[type=email]").waitFor();
  assert.deepEqual(await call("session"), signedOut);
  assert.deepEqual(await call("read", filters), [
    403,
    { code: "AUTH_REQUIRED" },
  ]);
  assert.equal((await call("login", { email, password: "wrong" }))[0], 403);
  assert.equal((await call("login", { email, password }))[0], 429);
  console.log("PASS Operations API, Chrome desktop and mobile, CV dialog");
} finally {
  await browser?.close();
  server.kill();
  rmSync(tmp, { recursive: true });
}
