# Direct Google Calendar & Meet — staging integration

Base: `461c5263582f8c8944f602b3833faf04a6c07110` (archive supplied from develop). The new booking page uses the existing `/api/booking.php` route instead of the Cal.com iframe and webhook. Other recruitment routes, SQLite databases, dependencies and deployment gates are unchanged. This implementation is deliberately **staging-only** and disabled by default; it is not a production release.

## 1. Apply and validate locally

From the repository root on `develop`, ensure the working tree is clean. Download the patch to `~/Downloads/ctrlup-google-booking-staging.patch` (adjust for the actual location). Run:

```sh
git branch --show-current
git status --short
git apply --check "$HOME/Downloads/ctrlup-google-booking-staging.patch"
git apply "$HOME/Downloads/ctrlup-google-booking-staging.patch"
git diff --check
git status --short
php -l public/api/booking.php
php -l public/api/booking-service.php
php -l server/booking-reminders.php
php server/test-google-booking.php
npm run build
```

If PHP is unavailable locally, use the existing GitHub Actions checks (PHP 8.3, PDO SQLite and mbstring). If `git apply --check` fails, do not force the patch. Check the branch and conflicting local changes. If the build passes, stage only these files and inspect the staged diff:

```sh
git add public/api/booking.php public/api/booking-service.php server/booking-reminders.php server/ctrlup-config.example.php server/test-google-booking.php src/components/BookingPage.jsx src/components/RecruitmentForms.jsx src/components/recruitment-forms.css src/components/PrivacyPolicy.jsx .github/workflows/ci.yml docs/DEPLOYMENT.md docs/GOOGLE_BOOKING_STAGING.md
git diff --cached --check
git diff --cached --stat
git commit -m "Implement direct Google booking for isolated staging"
git push origin develop
```

Do not merge into `main`. Keep `PRODUCTION_DEPLOY_ENABLED=false`. The workflow still deploys only the `develop` build to staging for this push. The new CI step runs mock booking tests before build/deployment. The supplied archive did not include the full Vite root or existing test directory; a real Vite build and existing repository tests must be run in the actual repository.

## 2. Google and private configuration

The OAuth client already exists, Calendar API is enabled, and the redirect URI `https://developers.google.com/oauthplayground` is used for one-time administrative authorization. Use both scopes: `https://www.googleapis.com/auth/calendar.events.owned` and `https://www.googleapis.com/auth/calendar.freebusy`. The selected Google account must own the staging calendar. A separate production calendar exists but is not used by this code. External/Testing refresh tokens expire after approximately seven days. Rotate exposed client secrets and revoke exposed tokens before storing replacement credentials; a successful OAuth exchange alone does not establish that rotation happened.

In Hostinger, keep the site password protected. Back up the private staging configuration, then open the existing `ctrlup-config.php` **outside** `public_html`. The CI archive shows the staging root as `/home/u363815104/domains/staging.ctrl-up.ro`; thus the private configuration is normally `/home/u363815104/domains/staging.ctrl-up.ro/ctrlup-config.php`. Do not edit the production file or replace the existing array. Merge this single key into the existing returned PHP array, preserving SMTP, Jooble, Claude, privacy and storage settings:

```php
'google_booking' => [
    'enabled' => false,
    'origin' => 'https://staging.ctrl-up.ro',
    'client_id' => 'REPLACE_WITH_CLIENT_ID',
    'client_secret' => 'REPLACE_WITH_NEW_CLIENT_SECRET',
    'refresh_token' => 'REPLACE_WITH_NEW_REFRESH_TOKEN',
    'calendar_id' => 'REPLACE_WITH_STAGING_CALENDAR_ID',
    'blocking_calendar_ids' => [],
    'management_key' => 'REPLACE_WITH_64_HEX_CHARACTERS',
    'test_email' => 'REPLACE_WITH_APPROVED_TEST_EMAIL',
    'horizon_days' => 30,
    'notice_minutes' => 120,
    'email_enabled' => false,
],
```

Generate the management key privately with `openssl rand -hex 32`. Do not post the output or screenshots of private config. This independent key is required to generate booking management links; rotating it invalidates existing links. Use a test attendee mailbox you control (preferably separate from the calendar organizer). Calendar ID must be the dedicated staging calendar ID from Integrate calendar, not `primary`, not the production calendar. Do not change the calendar ID of an existing booking database without a migration/reconciliation plan. Extra blocking calendars may be added using their actual calendar IDs if authorized; leave the list empty for isolated staging. Preserve private permissions and ensure PHP can write the existing private `data_dir`. The service creates `recruitment/booking-google/bookings.sqlite` and lock/quota files there. Set `enabled` to `true` only after staging CI is green and the new files are deployed. Do not copy this configuration into the public web root, repository, environment variables prefixed `VITE_`, or production.

## 3. Test the live staging flow

Open `https://staging.ctrl-up.ro/book-a-call.html` through the existing staging protection. The interface retains the page title and site form styles but replaces the third-party iframe with a date selector and timeslot buttons. The configured window is Monday–Friday, 10:00–20:00 Europe/Bucharest, 30 minutes per meeting, last slot 19:30. Suggested staging defaults: booking horizon 30 calendar days, minimum notice 120 minutes, no buffer; change only if desired. All times are validated server-side; DST is handled using the IANA timezone. FreeBusy is queried server-side. No Google API credentials appear in browser responses.

1. Load a weekday and select an available time. Create a manual busy event in the staging calendar, reload slots and verify it is excluded. Test weekend exclusion and lead time.
2. Submit dummy name/company/topic and the approved test attendee email. Verify exactly one Google Calendar event appears on the **staging** calendar. Google sends attendee invitations with `sendUpdates=all`. Verify delivery and RSVP from the attendee mailbox (Google invitation settings may affect whether it appears in the attendee's calendar). No production calendar event should appear.
3. Verify the Google Meet link. Conference creation can be asynchronous. Use Refresh status until the link appears. If it never appears, inspect the event and the account's supported conferencing settings; do not label Meet as working until it is verified.
4. Open another tab and check the same slot is unavailable. Test concurrent requests and a repeated submit with the same request key; verify a single event ID. The code serializes requests on a single shared filesystem and uses a deterministic provider event ID plus local pending reservations. It cannot atomically lock manual edits or other clients of Google Calendar; check external conflicts separately. Do not reload a browser tab with an uncertain creation result: retry the same request while the tab remains open. If uncertain, contact the operator and reconcile the SQLite record and Google event ID rather than issuing a new booking.
5. Save the private management link from the address bar (fragment). Use Reschedule and verify the same Google event ID moves, old time is released and new time unavailable. Cancel and verify the event is removed, notification delivered and slot becomes available. Repeat cancellation to check idempotency. Never share the link, as it is a bearer credential. A pending reschedule can be retried after refreshing its private status. Manual edits outside the booking application are not fully synchronized; avoid them during test except creating independent blocking events.
6. Confirm the private SQLite file exists and the site remains password protected. Attempt a different test attendee email and confirm the API rejects it. Confirm production remains unchanged.

## 4. Hostinger SMTP and scheduled work

Google Calendar invitations are separate from the application's SMTP confirmation/reminder. To enable the latter, privately upload the **new** `server/booking-reminders.php` to the staging root beside `ctrlup-config.php` (not to `public_html`). The existing CI workflow deploys vendor and dist, **not** private CLI worker files. Confirm the old legacy worker is not scheduled. Back up any existing worker before replacement. In staging private config set `email_enabled` to `true` after verifying staging SMTP. Internal and attendee notification recipients are both restricted to the approved staging test mailbox; the existing configured sender and SMTP credentials are reused. Do not enable a cron against production.

Configure Hostinger cron (every 5 minutes) with the PHP 8.1+ binary selected for your hosting account; the illustrative command is:

```sh
php /home/u363815104/domains/staging.ctrl-up.ro/booking-reminders.php /home/u363815104/domains/staging.ctrl-up.ro/public_html
```

Use the actual PHP executable path from hPanel if required. Test once manually via existing SSH or Hostinger cron and check the exit code. The worker reconciles successful-but-uncertain Google mutations by querying the event without making new bookings, waits for a valid Meet URL before SMTP confirmation, sends confirmation/reschedule/cancellation and a reminder within 24 hours, retries unsent mail on later runs, and removes expired completed local records. The worker holds the same lock as the API during short batches; a booking attempt may need retry during delivery. SMTP delivery is at-least-once (a crash after provider acceptance but before marking sent may result in duplicates), not guaranteed exactly-once. Google invitations may arrive in addition to SMTP messages. Unresolved pending records are intentionally retained and must be investigated before releasing their reservation. For pending operations, compare the SQLite `id`, `state`, `start` and `target` against Google Calendar; do not blindly delete rows or events. Never expose the database or management links in logs or screenshots.

## 5. Production release blockers (not implemented by this patch)

- Live staging Google Calendar, Meet, SMTP, cancellation/reschedule, concurrency, error recovery and cron tests have not run here. Verify these on Hostinger.
- OAuth production configuration, separate production OAuth credentials/token, approved Privacy Policy and provider retention/transfer details remain to be completed. The real privacy route in source is `/privacy.html` (footer links to it); the policy is only rendered when the existing private legal settings have been approved. The revised booking disclosure is a staging draft; review the legal policy/version and consent implications before deploying production. Do not set privacy flags solely to satisfy Google.
- Production is intentionally hard-disabled in this patch. Before go-live, remove staging restriction through a reviewed change, replace the attendee allowlist with a robust public anti-abuse mechanism (e.g. verified email/anti-bot challenge), add production-specific credentials and calendars, test actual hosting limits, calendar access/conflict handling, and agree on booking horizon/notice/buffer, retention and operational recovery. A shared file lock does not coordinate across hosts or independently edited Google events. Manual changes and cancellations on Google's side are not a full bidirectional sync.
- Review data deletion in Google Calendar, mailboxes and backups separately; local SQLite expiry alone does not delete provider copies. Review rate limits/abuse protection and handling of Google conference failure, stale pending requests, SMTP duplicates, and storage. Confirm production dry run and rollback before opening public scheduling.
- The historical `server/test-booking-api.php`, `server/test-booking-integration.php`, `server/test-setup.php` and archived direct OAuth setup document describe the superseded prototype. Do not run them as validation for this implementation; they were not altered here. `server/test-google-booking.php` is the new mock test. Composer dependency and lockfile are unchanged; direct REST uses existing PHP cURL, so no additional dependency is required.

## Rollback

Disable `google_booking.enabled` and `email_enabled`, disable the staging cron, and revert the staging commit if needed. Keep the staging SQLite database and Calendar event history for reconciliation; do not delete data just to rollback frontend assets. Do not merge or deploy production.
