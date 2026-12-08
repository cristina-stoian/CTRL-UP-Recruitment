# Deploy the CTRL-UP CV analyser

The Vite build includes `dist/api/analyze-cv.php` and its helper alongside the HTML entry points. The existing Claude Messages integration, structured response fields, four 25-point criteria, and analysis rate-limit configuration are carried over from the legacy files. Comments, verdicts, strengths and fixes are requested in English.

## Hostinger setup

1. Use PHP 8.1 or later with cURL, Fileinfo and OpenSSL. Set `upload_max_filesize` to at least `5M`, `post_max_size` above that, for example `8M`, and allow enough request time for analysis followed by SMTP. Use HTTPS and keep PHP error display off in production.
2. Run `npm run build` and upload the contents of `dist/` to `public_html`. Confirm that Hostinger executes PHP at `/api/analyze-cv.php`. Vite's output is local. Uploading the new build only requires copying the build files, without deleting other files in the live document root.
3. Put your real `ctrlup-config.php` **next to** `public_html`, never inside it. Merge the new settings from [ctrlup-config.example.php](ctrlup-config.example.php) into your existing private config. Preserve your configured model, API version, analysis limits and strong private hash salt where appropriate. Alternatively, set the server-side `CTRLUP_CONFIG_PATH` to an absolute private file. The endpoint rejects configs and data storage inside the document root. Keep PHP's `upload_tmp_dir` outside the document root as well.
4. Copy `composer.json` and `composer.lock` into that private directory and run `composer install --no-dev --no-interaction` there. Set `composer_autoload` to that private `vendor/autoload.php`. If Composer isn't available through Hostinger SSH, run the same install on a PHP-compatible machine and upload the resulting `vendor/` outside `public_html`. The legacy files included the Claude endpoint and config. They did not supply PHPMailer or authenticated SMTP configuration. [PHPMailer installation](https://github.com/PHPMailer/PHPMailer#installation--loading)
5. Set the SMTP fields below and enter an approved positive `cv_retention_days` value to enable optional sharing. Set `share_limit_per_ip_per_day` and `share_limit_total_per_day` independently of the analysis limits. Set `allowed_origins` to the exact HTTPS site origins.

| Private field | Hostinger Email value or placeholder |
| --- | --- |
| `smtp.host` | `smtp.hostinger.com` |
| `smtp.port` | `465` or `587` |
| `smtp.encryption` | `smtps` for 465 or `starttls` for 587 |
| `smtp.username` | `REPLACE_WITH_FULL_MAILBOX_ADDRESS` |
| `smtp.password` | `REPLACE_WITH_MAILBOX_PASSWORD` |

The authenticated mailbox is the sender. The recipient is fixed at `contact@ctrl-up.ro` on the server. Confirm the settings in hPanel before testing. [Hostinger SMTP settings](https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/)

## Local development

Use a separate private, untracked config for local tests, with synthetic fixtures and a test transport. Start PHP and Vite in separate terminals:

```sh
CTRLUP_CONFIG_PATH=/absolute/private/ctrlup-config.php npm run dev:php
npm run dev
```

If `CTRLUP_CONFIG_PATH` is omitted, PHP looks for the ignored `ctrlup-config.php` in the project root, outside the `public/` web root. The built-in PHP server accepts the default loopback Vite origins on port 5173. For a different Vite origin, add it to the private test config. If you use another PHP port, set `CTRLUP_PHP_ORIGIN` for Vite. The browser always calls the same-origin `/api/analyze-cv.php` path. A Vite-only session displays an unavailable service message when PHP is down.

## Consent, retention and review before launch

- Sharing is attempted after a successful CV analysis and only with separate explicit opt-in. The original PDF is attached in memory. PHP removes its upload after reading it, and the application stores neither CV copies nor scores in its own files. The email omits the analysis. SMTP acceptance is reported separately from the feedback. It does not confirm final inbox delivery.
- A private consent ledger stores a keyed PDF fingerprint for deduplication, a reference, timestamp, purpose, consent wording version, expiry and sharing state. It contains no CV, filename, contact details or score. Retries with an identical PDF do not send a new email while that record is retained. An uncertain SMTP outcome is reserved against retries until expiry. An operator can check the mailbox by reference.
- Copy `purge-cv-consents.php` to the private directory if you want to schedule expiry independently of upload traffic. Run `php /private/path/purge-cv-consents.php /absolute/path/to/public_html` from Hostinger Cron Jobs. The expiry date is included in each sharing email. Configure your mailbox retention procedure to delete expired email and download copies. The PHP command purges only the private consent ledger. Use the reference to locate copies when processing withdrawal or deletion requests.
- Review the [draft CV-analysis privacy text](../privacy.html) in the built page at `/privacy.html#cv-analysis` before launch. Confirm the controller details, legal basis, approved mailbox and metadata retention, rights and withdrawal process, Anthropic and Hostinger agreements, processing locations, and any transfer safeguards. Anthropic retention depends on the applicable API terms and actual workspace settings. The public text does not promise zero retention by the provider. [Anthropic commercial API retention](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) · [GDPR Article 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng#art_13)
- Keep the analysis advisory and candidate-facing. The endpoint does not calculate an employer-facing ranking, and sharing does not subscribe candidates to marketing.

## Recruitment enquiries and introductory calls

Deploy the full Vite dist directory, including enquiry-fields.json and api, as the public document root. PHP 8.1+ needs PDO SQLite, fileinfo, mbstring, SimpleXML and ZipArchive. Set post_max_size to at least 8M and upload_max_filesize to at least 5M. All five enquiry forms, including general contact, use the site's private PHP configuration, allowed_origins, hash_salt, data_dir and authenticated PHPMailer transport. Set allowed_origins to the site origins, including the exact Vite origin for local development.

The server returns a reference after committing the record. SMTP notifications go to contact@ctrl-up.ro and failed deliveries remain queued. Schedule the following CLI command every five minutes with the same private configuration and PHP user as the web service.

    php /private/path/recruitment-maintenance.php /absolute/path/public_html

The private data_dir/recruitment directory holds enquiries.sqlite and talent.sqlite. The submissions table records the reference, timestamp, source form, classification, JSON details and optional document bytes and extension. Retrieve records by reference through an authorised private SQLite client. Talent notifications contain the reference and document status. The maintenance job deletes expired talent registrations with their documents. Handle withdrawal by deleting the corresponding private record and apply an appropriate backup expiry policy.

### Cal.com configuration

1. Connect the host's actual Google or Outlook calendar to Cal.com for conflict checks and select the destination calendar for new events. Create a single-host event with one seat and disable overlapping bookings.
2. Set the schedule timezone to Europe/Bucharest. Start with Monday–Friday, 10:00–20:00, duration and start increments of 30 minutes. The last start is 19:30. Set minimum notice and the booking horizon in the event limits, for example 12 hours and 60 days. Working days, holidays, duration and availability can be changed in the provider.
3. Require full name, email and a Company name question with identifier company. Add an optional Discussion topic question with identifier topic. Enable immediate confirmation, attendee invitations, cancellation and rescheduling. Select a connected conferencing integration for meeting links.
4. Add an event-specific webhook pointing to https://YOUR_DOMAIN/api/booking.php for booking created, rescheduled and cancelled. Use the standard JSON payload and a unique random signing secret of at least 32 characters. Set cal_event_path and cal_webhook_secret in private ctrlup-config.php only after the calendar and event are ready. No calendar tokens belong in Vite environment variables.
5. Test a conflict, the notice window, a real booking, invitation delivery, rescheduling and cancellation against the connected calendar before launch. The embedded scheduler owns the availability recheck, event creation and attendee confirmation. Signed webhook deliveries create the INTRODUCTORY_CALL record and internal SMTP notification. Repeated deliveries of the same event are deduplicated.

Provider documentation: [scheduler embed](https://cal.com/embed) and [signed webhooks](https://cal.com/features/webhooks).

Review the [privacy release checklist and rights-request procedures](PRIVACY-OPERATIONS.md) before enabling candidate storage.
