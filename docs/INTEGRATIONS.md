# Integrations

PHP reads private configuration from the location described in [Deployment](DEPLOYMENT.md). The [PHP template](../server/ctrlup-config.example.php) and [environment example](../.env.example) identify field names. Keep credentials server-side. The settings below apply to routes in the public build.

## Recruitment forms and Hostinger email

`POST /api/enquiries.php` handles contact, hiring requests, proposals, partnerships and Talent Network submissions. Field definitions come from `public/enquiry-fields.json`. Set `hash_salt`, `data_dir`, `allowed_origins` and `composer_autoload`. PHP stores the record first in private `recruitment/enquiries.sqlite` or `talent.sqlite`. A 201 response confirms storage and returns a reference. Pending internal notifications are retried by the maintenance job.

Configure PHPMailer with `smtp.host=smtp.hostinger.com`, the full authenticated mailbox in `smtp.username` and its private password in `smtp.password`. Use port 465 with `smtps` or port 587 with `starttls`, according to the mailbox settings. Internal notifications go to `contact@ctrl-up.ro`. Verify receipt in the intended mailbox.

## Claude CV analyser

`POST /api/analyze-cv.php` accepts a PDF up to 5 MB with analysis consent. Configure `anthropic_api_key`, the provisioned `model`, supported `api_version`, private storage and a random salt. Preserve the existing four 25-point criteria, English comments, strengths and recommendations. The example analysis limits are 5 per IP and 200 total per day.

All PDF upload paths require qpdf 11+ with JSON v2, PHP Fileinfo and enabled `proc_open`. Install a maintained qpdf release in the web PHP worker's PATH or set `CTRLUP_QPDF` to its absolute executable path. Verify these through the site's PHP SAPI, which may differ from SSH. Enable file uploads, set `upload_max_filesize=5M`, `post_max_size=8M` or higher, and verify a writable, non-public temporary directory. Missing validation support fails closed; confirm availability on staging before any rollout. Keep cURL, TLS verification, the private configuration and writable private quota directory enabled. After dispatch, failed analyses consume a quota slot because the provider may already have processed the document.

Run `python3 tests/cv-analysis.py` for synthetic multipart tests against a local provider mock. The explicit `--live` flag uses the private local Anthropic settings and sends two synthetic CVs to the official API. It uses temporary storage and disables sharing.


Email sharing has separate consent, quota and expiry. Set an approved positive `cv_retention_days` and the two `share_limit_*_per_day` fields before enabling it. An opted-in message contains the original PDF, reference, date and consent confirmation. Sharing failure is reported separately from successful feedback. See [privacy operations](PRIVACY_AND_GDPR.md).

## Jooble Romania and candidate assessments

`GET /api/jobs?category=all` serves the Career Gallery. PHP queries the Romanian provider by category, retains the external ad link and attributes Jooble. Supply the Romanian `JOOBLE_API_KEY`, approved `JOOBLE_CACHE_TTL_SECONDS` (maximum 14,400) and a private writable `JOOBLE_CACHE_DIR` shared by PHP and cron. Local `npm run dev:php` can read `ctrlup-data/jooble-env.local` and defaults to a four-hour TTL. The app reserves up to 80 calls per UTC day against the stated provider allowance of 100. Six category calls per four-hour refresh use 36 calls on a normal day.

On Hostinger, the private PHP config can supply `jooble_api_key`, `jooble_cache_ttl_seconds` and `jooble_cache_dir` when their environment settings are absent or empty. Use the same config for scheduled jobs. The jobs endpoint accepts `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` and `utm_id` as optional text parameters. They do not affect the cache or provider query.

Check the gallery through Vite with `curl -sS 'http://localhost:5173/api/jobs?category=all'`. A fresh `ready` or `empty` result indicates a successful lookup. For `partial`, inspect the category status. For `quota`, check the shared ledger. For `access-restricted`, verify the hosting IP and regional key with Jooble. Confirm permitted display, caching and assessment CTA terms before public launch.

Listing availability and candidate intake have independent settings. For `POST /api/candidates/register`, configure all of the following after privacy approval:

| PHP environment setting | Required value |
| --- | --- |
| `CTRLUP_JOOBLE_REGISTRATION_ENABLED` | `1` to accept requests |
| `CTRLUP_CANDIDATE_DATA_DIR` | Private absolute writable directory |
| `CTRLUP_CANDIDATE_RETENTION_DAYS` | Approved assessment lifetime, 1–3650 days |
| `CTRLUP_CANDIDATE_PRIVACY_VERSION` | Current version from [privacy terms](../src/privacy-terms.json) |
| `CTRLUP_CANDIDATE_HASH_SALT` | At least 32 private random characters |
| `CTRLUP_CANDIDATE_ORIGINS` | Comma-separated exact HTTPS origins, or explicit local development origins |

The [private config template](../server/ctrlup-config.example.php) provides the corresponding `jooble_registration_enabled`, `candidate_data_dir`, `candidate_retention_days`, `candidate_privacy_version`, `candidate_hash_salt` and `candidate_origins` fields. Assessment environment variables take precedence even when explicitly empty. Also set the approved policy and `candidate_privacy_approved` in private PHP configuration. A jobs response with `registration.enabled=false` can still contain current listings. Registration stores the selected opportunity, candidate profile, PDF and consent evidence privately under a reference.

## Introductory calls

The deployed [booking handler](../public/api/booking.php) serves Cal.com. Connect the host calendar for availability and event creation. Configure a one-seat event in Europe/Bucharest, 30-minute slots, weekdays 10:00–20:00 (last start 19:30). Confirm holidays, minimum notice and booking horizon with the owner. Require name, email and a company question with identifier `company`. Use `topic` for the optional discussion question.

Set `cal_event_path` to the account/event or team/name/event slug and `cal_webhook_secret` to a unique secret of at least 32 characters. Configure booking created, rescheduled and cancelled webhooks at `https://YOUR_DOMAIN/api/booking.php`. GET returns the scheduler URL and disclosure flags. POST verifies the signed raw payload and records the event for internal notification. Set `booking_google_calendar`, `booking_google_meet` and `booking_hostinger_email` only for services actually connected and tested.

The archived direct Google Calendar prototype documents OAuth redirects, offline refresh tokens, FreeBusy checks and a reminder worker. The corresponding public PHP endpoints are absent in this release. Use Cal.com's connected calendar, conferencing and reminder settings for the current site.
