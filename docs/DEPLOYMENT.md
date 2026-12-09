# Hostinger deployment

The site runs at the domain root. Vite produces 13 HTML entry points and copies public assets and PHP handlers. The host must execute PHP and honour the two rewrites in [api/.htaccess](../public/api/.htaccess). Page navigation uses native HTML paths.

## Prepare a release

1. Back up the current public files, private settings and databases. Record the release and verify that the backups are readable.
2. For an application release run `npm ci` and `npm run build`. Use `npm run preview` to check static assets. Exercise PHP through the local development proxy or a staging PHP host. Documentation-only changes ordinarily require neither a build nor fresh ZIPs.
3. Stage **only the contents of `dist/`** under `public_html/`, including hidden runtime files such as `api/.htaccess`. Documentation belongs in the repository. Keep README files (including plain-text instructions), `docs/`, tools, tests, configs, databases and vendor dependencies outside the public file set.
4. Inspect the archive before upload. The existing ZIPs contain wrapper directories named `public_html/` and `private-files/`. Extract in a staging directory and copy the **contents** to their respective destinations. Avoid creating a second nested web root.

Run from the root to inspect an existing public package. The last command should print no entries. Keep `robots.txt` as a runtime asset.

```sh
unzip -tq deployment-corrected/public_html.zip
unzip -Z1 deployment-corrected/public_html.zip | head -20
unzip -Z1 deployment-corrected/public_html.zip | grep -Ei '(^|/)(docs|archive|node_modules|vendor|server|tests|\.git)(/|$)|\.md$|(^|/)readme([.]|$)|(^|/)\.env([./]|$)|\.sqlite$'
```

## PHP and private files

Use PHP 8.1+ with cURL, Fileinfo, OpenSSL, Mbstring, PDO SQLite, SimpleXML and ZipArchive. Set `upload_max_filesize` to at least 5M, `post_max_size` to at least 8M, a private upload temp directory and a timeout sufficient for Claude and SMTP. Enable HTTPS and turn off public error display.

Copy the [configuration template](../server/ctrlup-config.example.php) beside the document root as `ctrlup-config.php`, merging any existing private settings. Alternatively set `CTRLUP_CONFIG_PATH` to an absolute private file. Install the locked private dependencies using `composer install --no-dev --no-interaction` beside the private `composer.json` and `composer.lock`, or upload a compatible private vendor tree. Set `composer_autoload` to its absolute autoloader path.

Supply environment values to the PHP worker and its CLI jobs via the host's supported environment mechanism or a private PHP bootstrap. Copying a Vite environment file alone does not configure PHP. Give the PHP user access to the private config and writable data directories. Use owner-only permissions where supported. See [integration settings](INTEGRATIONS.md).

## Scheduled work

Run these private scripts with the same PHP version, private configuration and absolute document root as the site. Replace the sample paths.

| Frequency | Command |
| --- | --- |
| Every 5 minutes | `php /private/recruitment-maintenance.php /absolute/public_html` |
| At the approved gallery cache interval | `php /private/career-maintenance.php refresh /absolute/public_html` |
| Daily | `php /private/career-maintenance.php purge /absolute/public_html` |
| Daily | `php /private/purge-cv-consents.php /absolute/public_html` |

Check exit codes, notification retries and expiry using disposable records. The rewritten `booking-reminders.php` supports the staging-only Google booking integration. See [Google booking staging setup](GOOGLE_BOOKING_STAGING.md). Do not schedule it against production.

## Release and rollback

Use the [launch checklist](LAUNCH_CHECKLIST.md) against the staged package, then verify the same routes on the deployed host. If checks fail, restore the previous public assets and matching API/consent version together. Preserve submissions received since deployment. Restore private data only under a reviewed recovery plan that accounts for recent records and erasure requests.
