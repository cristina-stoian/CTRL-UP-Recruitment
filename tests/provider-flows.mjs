// Run via python3 tests/cv-analysis.py --browser. Reuse its isolated fixtures.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

const dir = process.argv[2];
const config = dir + "/config.php";
assert.equal(process.env.CTRLUP_CONFIG_PATH, config);
assert.match(process.env.CV_TEST_MOCK, /^http:\/\/127\.0\.0\.1:\d+\/$/);
assert.equal(process.env.CV_TEST_LIVE, "");
const email = "test@example.invalid";
const origin = "http://127.0.0.1:18948";
const password = randomBytes(20).toString("hex");
const settings = readFileSync(config, "utf8").replace(
  "return [",
  `
require_once getcwd().'/dist/api/privacy-settings.php';
return ['operations_staging'=>true,'allowed_origins'=>['https://staging.ctrl-up.ro'],
'google_booking'=>['enabled'=>true,'origin'=>'https://staging.ctrl-up.ro','test_email'=>'${email}',
'management_key'=>str_repeat('a',64),'horizon_days'=>30,'notice_minutes'=>120,'calendar_id'=>'test',
'client_id'=>'test','client_secret'=>'test','refresh_token'=>'test'],`,
);
writeFileSync(config, settings);
execFileSync("php", ["server/provision-admin.php", config, email], {
  input: password,
});

// Only replace Google's network transport in a private copy of the handler.
const handler = readFileSync("dist/api/booking.php", "utf8")
  .replace(
    "__DIR__ . '/booking-service.php'",
    "$_SERVER['DOCUMENT_ROOT'].'/api/booking-service.php'",
  )
  .replaceAll(
    "new BookingGoogle($b)",
    "new BookingGoogle($b,'offlineCalendar')",
  );
assert.ok(!handler.includes("new BookingGoogle($b)"));
writeFileSync(dir + "/booking.php", handler);
writeFileSync(
  dir + "/browser.php",
  `<?php
function offlineCalendar($url,$method,$raw) {
    $file=__DIR__.'/event.json';
    if (str_ends_with($url,'/token')) return [200,['access_token'=>'mock']];
    if (str_ends_with($url,'/freeBusy')) return [200,['calendars'=>['test'=>['busy'=>[]]]]];
    if ($method==='DELETE') return [204,[]];
    $event=is_file($file)?json_decode(file_get_contents($file),true):[];
    if ($method!=='GET') {
        $event=array_replace($event,json_decode($raw,true));
        file_put_contents($file,json_encode($event));
    }
    return [200,$event];
}
$_SERVER['HTTPS']='on';
$_SERVER['SERVER_NAME']=$_SERVER['HTTP_HOST']='staging.ctrl-up.ro';
if (($_SERVER['HTTP_ORIGIN']??'')==='${origin}') $_SERVER['HTTP_ORIGIN']='https://staging.ctrl-up.ro';
switch(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)){
    case '/api/admin/index.php': require $_SERVER['DOCUMENT_ROOT'].'/api/admin/index.php'; break;
    case '/api/analyze-cv.php': require $_SERVER['DOCUMENT_ROOT'].'/api/analyze-cv.php'; break;
    case '/api/booking.php': require __DIR__.'/booking.php'; break;
    case '/api/candidates/register': require $_SERVER['DOCUMENT_ROOT'].'/api/candidates/register.php'; break;
    case '/api/jobs': case '/api/jobs.php': http_response_code(503); break;
    default: return false;
}`,
);
const php = spawn("php", [
  "-S",
  "127.0.0.1:18948",
  "-t",
  "dist",
  dir + "/browser.php",
]);
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  assert.equal(php.exitCode, null);
  const context = await browser.newContext();
  context.setDefaultTimeout(6000);
  const page = await context.newPage();

  const listing = JSON.parse(readFileSync(dir + "/cache/jooble-listings.json"))
    .categories.networking;
  await page.context().route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/jobs")
      return route.fulfill({
        json: {
          jobs: listing.jobs,
          status: "ready",
          registration: { enabled: true, retentionDays: 30 },
          fetchedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 3600000).toISOString(),
        },
      });
    return route.continue();
  });
  const admin = await page.context().newPage();
  await admin.goto(origin + "/admin/");
  await admin.locator("input[type=email]").fill(email);
  await admin.locator("input[type=password]").fill(password);
  await admin.locator("form button.primary").click();
  await admin.locator(".stats").waitFor();
  async function inbox(category, count) {
    await admin.reload();
    await admin.getByRole("button", { name: "Inbox", exact: true }).click();
    await admin.getByLabel("Category").selectOption(category);
    await admin.getByText(count + " submissions", { exact: true }).waitFor();
    assert.equal(await admin.locator("tbody tr").count(), count);
  }
  await page.goto(origin + "/candidates.html");
  await page.getByText("Reject optional").click();
  await page.getByRole("button", { name: "Apply with CtrlUp" }).first().click();
  const form = page.locator(".career-registration-form");
  for (const [name, value] of Object.entries({
    fullName: "Browser Candidate",
    email,
    currentRole: "Engineer",
    currentLocation: "Test",
    yearsOfExperience: "4",
    additionalSkills: "Browser routing",
  }))
    await form.locator('[name="' + name + '"]').fill(value);
  await form.locator("[name=cv]").setInputFiles(dir + "/cv.pdf");
  await form.locator("[name=registrationConsent]").check();
  await form.locator("[name=futureContactConsent]").check();
  await form.locator("[type=submit]").click();
  await page.locator(".career-submission-status strong").waitFor();
  await page.keyboard.press("Escape");
  await inbox("JOOBLE", 2);
  await admin.getByText("Browser Candidate").click();
  await admin.getByText("Browser routing").waitFor();
  await admin.getByText("Network Engineer", { exact: true }).waitFor();
  admin.once("dialog", (d) => d.accept());
  await admin.getByText("Create Candidate", { exact: true }).click();
  await admin.getByText("Candidate created.").waitFor();
  await admin.keyboard.press("Escape");
  await admin.getByRole("button", { name: "Candidates", exact: true }).click();
  await admin.getByText("Browser Candidate").click();
  await admin.getByText("Browser routing").waitFor();
  await admin.getByText("CV · Available privately").waitFor();
  assert.equal(
    await admin.getByText("Network Engineer", { exact: true }).count(),
    0,
  );
  await admin.keyboard.press("Escape");
  await admin.getByRole("button", { name: "Documents", exact: true }).click();
  await admin.getByRole("button", { name: "Private CV", exact: true }).click();
  const record = admin.locator("dialog[open]");
  await record.getByText("Private source · access disabled").waitFor();
  assert.equal(await record.locator("a, input[type=file]").count(), 0);
  assert.equal(await record.getByRole("button", { name: /download/i }).count(), 0);
  await admin.keyboard.press("Escape");
  for (const share of [false, true]) {
    await page.locator(".cv-promo button").click();
    await page.locator("#cv-pdf").setInputFiles(dir + "/cv.pdf");
    await page.locator("#cv-ai-consent").check();
    if (share) await page.locator("#cv-share-consent").check();
    await page.locator(".cv-dialog [type=submit]").click();
    await page.locator(".cv-sharing-status").waitFor();
    await page.keyboard.press("Escape");
    await inbox("SHARED_CV", share ? 2 : 1);
  }
  await page.goto(origin + "/book-a-call.html");
  const next = page.getByLabel("Next month");
  await next.waitFor();
  if (await next.isEnabled()) await next.click();
  await page.locator(".booking-days button:enabled").last().click();
  await page.locator(".booking-slots button").first().click();
  for (const [name, value] of Object.entries({
    name: "Test",
    email,
    company: "Synthetic",
  }))
    await page.locator('.booking-panel [name="' + name + '"]').fill(value);
  await page.locator(".booking-panel form .btn-primary").click();
  const move = page.getByRole("button", { name: "Reschedule" });
  await move.waitFor();
  await inbox("BOOKING", 1);
  await move.click();
  await page.locator(".booking-slots button").last().click();
  await page.getByText("Confirm new time").click();
  await move.waitFor();
  await inbox("BOOKING", 1);
  page.once("dialog", (d) => d.accept());
  await page.getByText("Cancel booking").click();
  await page.getByText("Booking cancelled").waitFor();
  await inbox("BOOKING", 1);
  await admin.locator("td button").click();
  await admin.getByText("cancelled", { exact: true }).waitFor();
  console.log("PASS Chrome candidate, CV and booking workflows through Inbox");
} finally {
  php.kill();
  await browser?.close();
}
