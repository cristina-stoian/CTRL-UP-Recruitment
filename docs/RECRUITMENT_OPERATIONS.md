# Recruitment Operations · Phase 4

## Hostinger staging

Keep the existing administrator, Basic Auth, private configuration, PHP extensions and SQLite database. No new keys, OAuth scopes, SQL imports, account provisioning or additional cron schedules are required. Production access stays disabled.

1. Confirm a current private backup and the permissions described in [ATS setup](ATS.md). The staging deployment updates the admin bundle, PHP helpers and private cleanup script.
2. Open https://staging.ctrl-up.ro/admin/ through Basic Auth and sign in. The first authorized Operations work request, including the Overview refresh, installs version 1 inside the existing database. Opening Tasks and selecting Refresh also triggers initialization. The migration runs in a transaction after the ATS and CRM migrations. Repeated requests leave the schema intact.
3. From the staging domain owner's SSH account, verify the installed version and referential integrity without printing records.

```sh
cd "$HOME/domains/staging.ctrl-up.ro" || exit 1
php -l purge-ats.php
php -r '$c=require "ctrlup-config.php"; $f=realpath($c["data_dir"]."/operations-staging.sqlite"); if (!$f) exit(1); $db=new PDO("sqlite:".$f); echo "Work version ",$db->query("SELECT MAX(version) FROM work_migrations")->fetchColumn(),PHP_EOL,"Foreign key violations ",count($db->query("PRAGMA foreign_key_check")->fetchAll()),PHP_EOL;'
```

Expect version 1 and zero violations. A missing work_migrations table before the first authorized request is normal. If initialization fails, check PHP SQLite support, disk space and owner write access to the private directory and database. Preserve the existing database.

4. Keep the existing hourly [ATS cleanup job](ATS.md). Check its next output for operational, CRM and ATS counts. If the job is absent, use minute 0 and all other hPanel schedule fields set to *. The command deletes expired records.

```sh
php "$HOME/domains/staging.ctrl-up.ro/purge-ats.php" "$HOME/domains/staging.ctrl-up.ro"
```

## Daily use

- Calendar displays appointments in Europe/Bucharest. Select a day for a 31-day agenda. Week starts Monday. Task and CRM deadlines use their stored date and roll over at midnight UTC. The booking feed reads the private website booking database. Confirmation reflects the last recorded Google sync. Pending changes keep the last recorded start until confirmed. Cancelled bookings remain visible as history. An unavailable source displays a warning.
- Schedule internal interviews from Applications or Interviews. Enter the local time and timezone. For ambiguous clock changes use UTC. Editing the scheduled time records a reschedule. Cancellation and previous times remain in History. Feedback and recommendations require human review. They never advance or reject an application. Commercial meetings are internal too. Neither workflow issues invitations or writes to Google.
- Create tasks from Tasks or related ATS and CRM details. All Tasks includes existing CRM reminders. Edit reminders in Business Development. My Tasks uses the assigned administrator. Completing a task records its completion time. Reopening clears that time and preserves status history.
- The bell shows open assignments, overdue tasks, upcoming internal appointments within seven days and follow-ups through the next seven days, including overdue reminders. Overdue takes precedence over assignment. Opening a notice marks it read. Read state is per administrator and deadline. Visible pages refresh every minute without renewing idle sessions. There are no external notifications.
- Documents stores metadata only. Use synthetic titles and versions. Synthetic test records attribute the simulated uploader to the recording administrator. An existing eligible private CV appears once per candidate with access disabled. There are no file inputs, download URLs or previews. Keep real file access disabled pending verified MFA, granular permissions and a protected serving mechanism.

## Retention and security

The existing staging host, origin, admin role, session and CSRF checks apply to every work action. Writes use revision checks and record the actor, action, time and status. Reopen stale records before editing. Keep personal details out of titles. Notes and feedback are retrieved on demand. Booking management tokens and document paths are excluded.

Tasks and appointments use the configured enquiry retention period capped by linked expiry. Document retention runs through the selected UTC date, capped by linked expiry, and cannot be extended by editing. Inaccessible or archived parents hide linked work. Foreign keys cascade deletion to dependent records, feedback and history. Work requests and the existing private purge script remove expired records. Notification receipts contain opaque fingerprints and are reconciled on refresh. Public source retention jobs remain separate.

## Automated checks

After a staging build, run `node tests/operations.mjs` for the isolated SQLite migration, API and Chrome suites, including `tests/work.mjs`. Run `python3 tests/cv-analysis.py --browser` with local Chrome for synthetic provider workflows and private CV restrictions. CI runs the Operations suite after building. The local browser tests cannot establish the state of Hostinger's private database or scheduled jobs.
