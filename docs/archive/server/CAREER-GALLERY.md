# Career Gallery setup

The React gallery lives on `/candidates.html#career-gallery`. The existing PHP backend provides `GET /api/jobs?category=networking` and `POST /api/candidates/register`. The server also supports the corresponding `.php` paths. Gallery requests accept `all` or one of the six configured category identifiers.

## Jooble configuration

Request a key for Romania, then supply it to the PHP process as `JOOBLE_API_KEY`. The backend sends one request per category to the Romanian API, using `location: "Romania"`, comma-separated job titles and `companysearch: false`. Jooble documents country names as valid locations and demonstrates comma-separated titles. The documentation leaves precise matching semantics to its search algorithm. Listings retain provider links and Jooble attribution. [Romanian API portal](https://ro.jooble.org/api/about), [REST API reference](https://help.jooble.org/en/support/solutions/articles/60001448238-rest-api-documentation), [connection guide](https://help.jooble.org/en/support/solutions/articles/60000922689-how-to-connect-to-the-jooble-rest-api)

Confirm the cache duration and listing display conditions with Jooble before enabling live results. The public guides refer to separate API terms and give no cache duration. Set `JOOBLE_CACHE_TTL_SECONDS` to the approved number of seconds. The application caps it at 14,400 seconds. A missing duration or key leaves live results unavailable. [Jooble connection guide](https://help.jooble.org/en/support/solutions/articles/60000922689-how-to-connect-to-the-jooble-rest-api), [Jooble terms](https://ro.jooble.org/info/terms)

The cache and quota ledger are shared by all requests using the same private `JOOBLE_CACHE_DIR`. The default is `ctrlup-data` next to the PHP document root. Use one shared writable filesystem and the same cache directory for HTTP and scheduled refreshes. Six successful refreshes at four-hour intervals use 36 requests per day. Reservations count before contacting Jooble, cap requests at 80 per UTC day and persist across PHP restarts. A provider quota response pauses refreshes until the next UTC day. Transient errors allow at most one deferred retry per refresh window. Expired listings are removed on the next cache read or maintenance run. [Jooble quota documentation](https://help.jooble.org/en/support/solutions/articles/60001448238-rest-api-documentation)

## Local development

Use PHP 8.1 or later with cURL, Fileinfo and Mbstring. Start PHP with `npm run dev:php`. The local launcher loads `JOOBLE_API_KEY` from the private `ctrlup-data/jooble-env.local` file (format: `JOOBLE_API_KEY=YOUR_KEY`). It defaults to a four-hour development cache. Exported variables take precedence. Production PHP and maintenance jobs use their own environment and require an explicitly configured cache duration.

Start the frontend in a second terminal and check the response through Vite's PHP proxy.

```sh
npm run dev
curl -sS 'http://127.0.0.1:5173/api/jobs?category=all'
curl -sS 'http://127.0.0.1:5173/api/jobs?category=networking'
php tests/career-gallery.test.php
npm run build
```

A `ready` or `empty` response with `fetchedAt` confirms a successful provider lookup. `partial` means at least one requested category is temporarily unavailable. The server reports failures using codes in the response. `access-restricted` indicates that Cloudflare challenged the server's request. Ask Jooble to verify API access from the hosting server. [Cloudflare challenge detection](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/)

## Candidate registrations

The Career Gallery opens registrations only with `CTRLUP_JOOBLE_REGISTRATION_ENABLED=1` and the following private PHP settings. Keep the switch off until Jooble confirms the independent registration CTA is permitted and the operator has reviewed the privacy text and access controls.

| Environment variable | Purpose |
| --- | --- |
| `CTRLUP_CANDIDATE_DATA_DIR` | Absolute writable path outside `public_html`, accessible only to the PHP user |
| `CTRLUP_CANDIDATE_RETENTION_DAYS` | Approved positive number of days for storing profiles and CVs |
| `CTRLUP_CANDIDATE_PRIVACY_VERSION` | Version of the reviewed notice and consent wording |
| `CTRLUP_CANDIDATE_HASH_SALT` | Private random value of at least 32 characters for rate-limit identifiers |
| `CTRLUP_CANDIDATE_ORIGINS` | Comma-separated HTTPS origins such as `https://YOUR_DOMAIN` and `https://www.YOUR_DOMAIN` |

For isolated PHP built-in server tests, use `http://127.0.0.1:5173` or your actual loopback Vite origin. Use synthetic profiles and PDF files. The form accepts PDF CVs up to 5 MB. PHP checks the upload, MIME type and PDF header and trailer, then stores the file and profile together in a private directory. Access for authorised staff happens through the private storage account. Operator document review should include the hosting team's malware-scanning procedure. Future contact permission is optional and stored separately. Staff can locate the record by the submitted reference.

## Deploy on the existing PHP hosting

1. Run `npm run build` and upload the contents of `dist/` into `public_html`. Include `api/.htaccess`. It maps the two public API routes to their PHP handlers. For a server with its own rewrite configuration, route `/api/jobs` to `/api/jobs.php` and `/api/candidates/register` to `/api/candidates/register.php`. Keep the site's existing PHP and HTTPS setup. Use `upload_max_filesize=5M`, `post_max_size=8M` or higher and a private PHP upload temporary directory.
2. Set the environment variables for the PHP worker. On a server with a managed FPM pool use private pool configuration, for example `env[JOOBLE_API_KEY] = REPLACE_WITH_ROMANIAN_KEY`. If a shared host supports per-directory `auto_prepend_file`, point the `api/.user.ini` setting at a PHP bootstrap outside `public_html` with owner-only permissions. That bootstrap can set the environment with `putenv('JOOBLE_API_KEY=REPLACE_WITH_ROMANIAN_KEY')` and the corresponding approved settings. Confirm which mechanism the hosting plan supports. [PHP-FPM environment configuration](https://www.php.net/manual/en/install.fpm.configuration.php), [PHP per-directory settings](https://www.php.net/manual/en/configuration.file.per-user.php), [Hostinger PHP settings](https://www.hostinger.com/support/which-php-extensions-and-configuration-options-are-supported-at-hostinger/)
3. Keep the secret bootstrap or environment file outside the web root and Git. Keep cache and candidate storage private with directory mode `0700`. Disable PHP error display and body logging for the registration route.
4. Copy `server/career-maintenance.php` to a private directory. Schedule cache refreshes at the approved interval and purge expired candidate files daily with the same PHP user and environment as the site. With a private bootstrap, supply `php -d auto_prepend_file=/absolute/private/career-env.php` for the CLI jobs.

```sh
php /absolute/private/career-maintenance.php refresh /absolute/public_html
php /absolute/private/career-maintenance.php purge /absolute/public_html
```

Use the refresh command to verify the real API key. It reports cache status, a sanitized failure reason and the number of listings. It uses the same quota ledger as the website. Confirm the public gallery and original ad links on the deployed domain, then review the candidate notice at `/privacy.html#candidate-registration` before switching registrations on.
