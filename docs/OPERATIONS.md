# CTRL-UP Operations · Phases 1–4

## Scope and separation

Vite emits an independent /admin/index.html with React, Lucide and local CSS. The workspace uses in-memory navigation. Refresh returns to Overview. No marketing entry, telemetry, external fonts or third-party scripts are loaded. The admin directory supplies Apache/LiteSpeed headers and a directory index. Keep the existing root rules, staging Basic Auth and HTTPS redirect. Exempt /admin/ and /api/admin/ from public SPA rewrites, CDN and LiteSpeed caching. No production API access is implemented.

The only API entry is POST /api/admin/index.php with same-origin JSON. It requires the exact staging HTTPS virtual host, a private opt-in and an initialized account store. Login and session bootstrap require the fixed Origin and JSON content type. Reads and logout additionally require a session-bound CSRF value in the body. The browser holds it in memory. There is no CORS grant. Each login issues a fresh random 256-bit host-only Secure, HttpOnly, SameSite=Strict cookie. SQLite stores its SHA-256 digest. The server checks current admin membership, 30 minutes since last read and eight hours since login. Logout deletes the session. Six attempts per source in 15 minutes include successful logins. Audit records contain event, epoch time, internal user ID when available and a keyed source digest. Restrict audit access and agree retention before operational use. Never log POST bodies, cookies or headers.

## Phase 4 recruitment operations

[Recruitment Operations](RECRUITMENT_OPERATIONS.md) covers Calendar, Tasks, Interviews, Documents, Overview and internal notifications. The first authenticated work request installs the additive schema. Keep the existing private configuration and hourly cleanup schedule. Background polling checks authorization and CSRF without extending session inactivity limits. Internal appointments do not send invitations. Document access remains disabled.

## Phase 2 recruitment

See [ATS architecture and Hostinger setup](ATS.md) for the staging migration, scheduled retention cleanup, access rules, tests and rollback. Existing administrators can use Candidates, Job Orders and Recruitment Pipeline under Recruitment. The Overview recruitment figures are a current snapshot across all dates. The date range still applies to submission metrics. The Inbox retains the original submissions. Its candidate actions write only to the private ATS.

Create an open internal job and a candidate, then choose New application from either profile or from the board. Open a card for notes and history. Drag a card or use its stage selector. Enter a reason when rejecting or withdrawing. Archive hides a profile or job from active work. Erasure permanently removes the ATS candidate and dependent records.

## Phase 3 business development

See [CRM setup and workflows](CRM.md) for company profiles, business contacts, opportunities, follow-ups, access rules and retention. Companies, Contacts and Sales Pipeline are under Business Development. Manage opportunities from the sales board or a linked company. The Overview reports current counts and open estimates by currency independently of the Inbox date range. Only confirmed actions link an enquiry or create an opportunity. The existing private cleanup command now handles CRM expiry alongside ATS expiry.

## Hostinger staging after review

1. Use the staging domain's SSH account. Keep production files, salts, credentials and data entirely separate. Verify PHP 8.3 with PDO SQLite, SQLite3, curl, openssl, mbstring, fileinfo, zip and SimpleXML. Check that CLI and web PHP match and that HTTPS is reported as on with SERVER_NAME staging.ctrl-up.ro. Disable display_errors. Keep root .htaccess and .htpasswd. Use only synthetic records for acceptance.
2. Copy both server/provision-admin.php and server/provision-admin.sh by SFTP to the staging domain directory alongside ctrlup-config.php, outside public_html. CI only syncs dist, vendor and Composer metadata. Do not copy the repository into public_html. In SSH run the following from the staging account.

```sh
cd /home/u363815104/domains/staging.ctrl-up.ro
umask 077
mkdir -p ctrlup-data
chmod 700 ctrlup-data
chmod 600 ctrlup-config.php provision-admin.php
chmod 700 provision-admin.sh
php -m
```

3. Merge these keys into the existing private staging configuration. Preserve the existing unique random hash_salt of at least 32 characters. For a fresh install generate one privately with php -r 'echo bin2hex(random_bytes(32));'. Changing an existing salt affects deduplication and quotas. Match the actual existing private storage paths. CTRLUP_CANDIDATE_DATA_DIR takes precedence over candidate_data_dir.

```php
'operations_staging' => false,
'data_dir' => __DIR__.'/ctrlup-data',
'candidate_data_dir' => __DIR__.'/ctrlup-data/candidates',
'allowed_origins' => ['https://staging.ctrl-up.ro'],
```

4. **Skip provisioning for an existing administrator.** Existing accounts and sessions use the same database and private configuration. For a new administrator, provision from an interactive SSH terminal with a unique email and a generated 16–72 byte password entered at the hidden prompt. Replace the example address. This initializes operations-staging.sqlite with users, sessions and audit tables and inserts one administrator. Duplicate emails fail. PHP must own the private directories (0700) and database (0600).

```sh
php -l ctrlup-config.php
bash ./provision-admin.sh "$PWD/ctrlup-config.php" operator@example.invalid
chmod 600 ctrlup-data/operations-staging.sqlite
```

The Bash wrapper reads the password silently with `IFS= read -r -s` and pipes it to PHP on standard input. Run the wrapper from the directory above. Do not pass a password as an argument or environment variable, or run the PHP script interactively. Hostinger can keep PHP system() disabled.

5. After review use the existing develop staging workflow. Verify public_html/admin/.htaccess was transferred. With the flag false, sign-in must be unavailable. Set operations_staging to true only in the private staging file. Visit https://staging.ctrl-up.ro/admin/ through Basic Auth. Verify no-store and noindex on the HTML and API, no analytics requests, HTTP 200 with authenticated false for signed-out session bootstrap, HTTP 403 with INVALID_CREDENTIALS for an incorrect password, cookie flags after login, refresh, UTC dates and counts against fixtures. Check Inbox search, details, logout and failed replay of the old session. Verify production cannot authenticate. Keep the existing host check and Basic Auth protection. The hosting layer owns HTTP 401 challenges. Operations returns HTTP 403 with AUTH_REQUIRED or SESSION_EXPIRED for protected actions without a valid session, CSRF_INVALID for a failed CSRF check and FORBIDDEN for denied access. An expired session bootstrap returns HTTP 200 with authenticated false and expired true. Successful logout returns HTTP 200 with authenticated false.
6. To disable, set the flag false. To revoke all outstanding sessions before re-enabling, run the following from the same directory.

```sh
php -r '$c=require "ctrlup-config.php"; (new PDO("sqlite:".$c["data_dir"]."/operations-staging.sqlite"))->exec("DELETE FROM sessions");'
```

## Integration audit

The admin logo uses the public 5px gap on both sign-in and navigation. The admin stylesheet mirrors the public palette in src/styles.css and bundles Inter and Plus Jakarta Sans locally. Public pages and tracking remain separate.

All results below refer to automated tests against temporary private storage. Every submission goes to the read-only Inbox and contributes to the selected period’s submission count and daily totals. Storage names are relative to the configured private data directory except for Jooble.

| Website feature | Backend endpoint | Storage source | Admin destination | Test result | Remaining limitations |
| --- | --- | --- | --- | --- | --- |
| General Contact | /api/enquiries.php | recruitment/enquiries.sqlite for companies, recruitment/talent.sqlite for candidates | General contact, company enquiries for companies only | Pass, both variants | No SMTP delivery test |
| Talent Network | /api/enquiries.php | recruitment/talent.sqlite | Talent network, registrations | Pass, four form steps and consent | No document access |
| Hiring Requests | /api/enquiries.php | recruitment/enquiries.sqlite | Hiring request, company enquiries | Pass | Attachments excluded |
| Proposal Requests | /api/enquiries.php | recruitment/enquiries.sqlite | Proposal, company enquiries | Pass | Notification delivery unverified |
| Partnership Enquiries | /api/enquiries.php | recruitment/enquiries.sqlite | Partnership, company enquiries | Pass | Notification delivery unverified |
| Jooble registration | /api/candidates/register → register.php | candidate_data_dir/registration-*/profile.json | Jooble, registrations, selected job and skills | Pass, server-selected title and additional skills | Synthetic listings, Hostinger rewrite unverified |
| Shared CV | /api/analyze-cv.php | cv-consents.json | Shared CV receipts | Pass, opt-out, opt-in, failed send and duplicate | Simulated Claude and SMTP, no analysis or PDF |
| Calendar booking | /api/booking.php | recruitment/booking-google/bookings.sqlite | Booking and next meetings | Pass, retry, reschedule, cancellation and expiry | Mock Google transport, no live invitations |

The browser tests submit the public React forms and read Operations through its authenticated API. The provider suite uses a temporary copy of the booking handler with an injected offline Google transport, a local Jooble fixture, a mock Claude server and an offline mail class. The tests do not establish live Hostinger permissions, provider connectivity or staging authentication. GitHub Actions deployment success confirms the staging transfer only. Use the existing administrator for the separate Basic Auth and read-only smoke checks above. No configuration change, reprovisioning or data migration is required.

## Source definitions

- recruitment/talent.sqlite and recruitment/enquiries.sqlite supply submissions by submitted UTC. Expired entries and document columns are excluded. Hiring, commercial proposal, recruitment partnership and company general contacts count as company enquiries.
- Jooble registration-*/profile.json supplies explicitly registered unexpired profiles. Only selected contact and opportunity fields are returned. Once assessmentExpiresAt passes, opportunity details are omitted even if future-contact permission still retains the profile. Total registrations counts retained Talent Network and Jooble records across all dates. New registrations uses the selected inclusive UTC range. These are submissions, so a person registering twice counts twice.
- cv-consents.json supplies only unexpired sent receipts with affirmative sharing consent. The mixed ledger also holds consent decisions. Analysis results, PDFs and contact details are unavailable from these receipts. Other decisions are omitted.
- recruitment/booking-google/bookings.sqlite supplies bookings by creation time. Expired bookings are excluded. Rescheduling changes the time on the same reference. Cancellation retains history until expiry. Upcoming meetings show up to five confirmed future starts across all dates. No Calendar calls, meeting URLs or management tokens.
- Recent activity is submission activity. Overview defaults to 30 UTC days and shows the latest five active dates. A partial-results warning lists missing, unreadable or malformed sources by friendly name. Readable records remain available. Treat totals as incomplete while this warning appears. A valid empty store raises no warning. A missing store may mean its first submission has yet to arrive. Check private paths, owner permissions and schema before interpreting zero counts. The reader deduplicates by category and reference, preserving independent submissions with distinct references. Filtering, sorting and pagination run in PHP over a per-request in-memory scan with 15 rows per page. Benchmark before increasing volume. No persisted index or submission copy.

## Candidate analyser

The React section reuses /api/analyze-cv.php and cv-sharing.php. Keep the existing private anthropic_api_key, model, api_version, limit_per_ip_per_day and limit_total_per_day. Confirm the configured model and version with the authorized provider account before live use. Keep cv_allow_active_pdf_analysis false. Set PHP upload_tmp_dir outside public_html with mode 0700, upload_max_filesize=5M and post_max_size=8M. CI installs server/composer.lock dependencies to the private vendor directory. Set composer_autoload to __DIR__.'/vendor/autoload.php'. For local development run npm run dev:php and npm run dev in separate terminals with synthetic configuration.

Use smtp.host smtp.hostinger.com, smtp.port 465, smtp.encryption smtps (or 587 and starttls), smtp.username the authenticated mailbox address and smtp.password its private SMTP password. Keep the server recipient fixed at contact@ctrl-up.ro. Configure share_limit_per_ip_per_day and share_limit_total_per_day separately. Sharing requires candidate_privacy_approved true, approved positive cv_retention_days and a valid privacy_policy. SMTP acceptance does not guarantee inbox delivery. Review ambiguous sends manually. Schedule the existing consent purge per the privacy runbook and separately remove expired copies from mailbox, backups and exports.

Obtain approval for privacy_policy.controller, address, hosting, transfers, provider_retention, effective_date and approved_version matching src/privacy-terms.json. Confirm actual Anthropic processing locations, retention and training terms, hosting and mail subprocessors, safeguards, withdrawal handling, consent evidence lifetime and mailbox deletion process. Analysis transmits the PDF to Anthropic. Optional sharing emails the original after successful analysis. No score goes to recruiters. See PRIVACY_AND_GDPR.md. No policy approval is implied.

## Verification and next phase

Run npm ci, npm run build -- --mode staging, node tests/operations.mjs, node --test tests/*.test.js, php tests/career-gallery.test.php, php server/test-google-booking.php and python3 tests/cv-analysis.py --browser. Run both browser suites after the staging build. The provider suite uses port 18948. CI runs the Python suite without --browser. Use Node 22.13+ with node:sqlite, Chrome, PHP and qpdf. Browser fixtures use temporary private stores and a loopback-only router on port 18947 simulating staging HTTPS server variables. Never deploy the router. No live provider calls are required.

Before any production access add WebAuthn or equivalent MFA after password verification and before session creation. Verify enrollment, recovery, revocation, per-role authorization, rate controls, log retention and hosting isolation. Use independent production configuration, session namespace and database only after review.

The ATS, CRM and recruitment operations regression tests run inside tests/operations.mjs after the Vite build in CI. The staging workflow also copies server/purge-ats.php outside public_html. Keep the private cleanup schedule separate from the public submission retention jobs. Explicit CRM links use the reserved ATS company reference. Public submission storage stays separate. Automated communications and accounting are outside this release.
