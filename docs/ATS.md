# CTRL-UP Operations · Applicant Tracking System

## Hostinger staging

Use only synthetic data on staging. No changes to the existing administrator, Basic Auth files, public submissions or credentials are required. No new configuration keys are needed. Keep the same data_dir, candidate_data_dir, operations_staging and hash_salt described in [Operations](OPERATIONS.md). Candidate access requires the existing candidate_privacy_approved setting and valid approved privacy_policy fields matching the current wording version. Review approval before enabling any previously disabled setting. No production host is allowed.

1. Check the existing private backup and permissions. The domain owner needs write access to the private database and parent directory for SQLite journals. Use PHP 8.3 with PDO SQLite, SQLite3 and mbstring. Keep the directory at 0700 and the database at 0600. The develop workflow transfers dist to staging, retains the existing root .htaccess and .htpasswd and installs purge-ats.php next to the private configuration.
2. Sign in at https://staging.ctrl-up.ro/admin/ using the existing credentials and open Candidates. The first successful authenticated ATS request, including the Overview metrics request, initializes version 1 inside operations-staging.sqlite. No seed data or re-provisioning is needed. The migration and writes use a transaction. No existing table is dropped or replaced.
3. In the staging SSH account verify the schema and the PHP CLI path. The following commands print only the version, a count of integrity violations and the cleanup count.

```sh
cd /home/u363815104/domains/staging.ctrl-up.ro
umask 077
command -v php
php -l purge-ats.php
chmod 600 purge-ats.php
php -r '$c=require "ctrlup-config.php"; $f=realpath($c["data_dir"]."/operations-staging.sqlite"); if (!$f) exit(1); $db=new PDO("sqlite:".$f); echo "ATS version ",$db->query("SELECT MAX(version) FROM ats_migrations")->fetchColumn(),PHP_EOL,"Foreign key violations ",count($db->query("PRAGMA foreign_key_check")->fetchAll()),PHP_EOL;'
php purge-ats.php "$PWD"
```

Expect version 1 and zero foreign key violations. Running the purge removes expired ATS profiles, including archived ones. In hPanel under Advanced → Cron Jobs add a custom command with minutes 0 and all other schedule fields set to *. Use the absolute PHP path printed by command -v php in place of php if the cron environment lacks it.

```sh
php /home/u363815104/domains/staging.ctrl-up.ro/purge-ats.php /home/u363815104/domains/staging.ctrl-up.ro
```

Verify the first run in hPanel. CI does not configure cron. ATS requests already enforce the deadline and purge expired data on successful operations. The hourly job also cleans up during inactivity. The same command purges expired CRM contacts, activities and source links once the CRM schema exists. Keep the original Jooble, submission and CV maintenance processes running independently. Apply the approved backup retention schedule separately.

4. Verify with a synthetic incomplete profile, an explicit recruitment basis and retention date, two open jobs and two applications. Move one to Interview, refresh and check the other stage and the Overview. Verify logout and Basic Auth. Never test using a live candidate. If the migration fails, inspect the private directory permissions and database version before retrying. To roll back, disable operations_staging and deploy the reviewed previous application revision to staging. Preserve the private database and retention cleanup. Older readers ignore the additive tables. Preserve the matching private purge script and schema helper if the old build lacks them. Do not restore an outdated database over newer sessions, submissions or deletion decisions.

## Storage and request model

The React workspace uses the same POST /api/admin/index.php session, origin, admin role, HTTPS staging host and CSRF checks as Inbox. The ats action accepts list, metrics, source, detail, candidate, job, application, move, import, link, archive and erase. Unknown actions are rejected. No ATS route serves documents. Writes use server-generated random references, prepared statements, validation and BEGIN IMMEDIATE. Revision checks reject stale edits. A conflict requires refresh. The schema version is recorded in ats_migrations. A newer unknown version fails closed.

| Entity | Relationship and constraints |
| --- | --- |
| ats_candidates | Validated profile fields, absolute expiry, archive flag and revision. A manual record needs a name, phone or email, a documented recruitment basis and a retention date. Optional fields stay empty. |
| ats_sources | Unique source type and original reference linked to one candidate. A candidate may have multiple links. |
| ats_jobs | Internal role, company name, nullable company_ref set only by an explicit [CRM](CRM.md) link, status and revision. No external job is created from a Jooble listing. |
| ats_applications | One row per candidate and internal job pair. Both references are immutable. Recruitment stage belongs to the application. New applications require an open job. |
| ats_history | Initial stage and each transition with UTC time, actor and decision reason. |
| ats_notes | Append-only notes attached to exactly one candidate, application or job. Keep candidate-specific information out of job notes. |
| ats_events | Object reference, event type, actor and UTC time. Audit entries contain no profile fields, notes, reasons, passwords, tokens or documents. They survive profile deletion. |

The assignee is a recruiter label. The authenticated actor comes from the users table. Assignment confers no permissions. The staging administrator can view all eligible records. List filtering, sorting and pagination operate on an authorized in-memory summary in the browser, 15 rows per page. Notes, full profiles and timelines load on demand. The PHP service rechecks linked sources per request. Benchmark volume and move to server paging before scaling. Refresh to see another operator's changes.

## Purpose, linking and retention

- Talent Network requires an unexpired submission with affirmative participation consent at the current version. Jooble requires registration plus separate affirmative, current and unexpired future-contact consent. Assessment-only and expired entries cannot be imported. Import uses a field allowlist, omits external opportunity metadata and never reads document bytes. Talent CV availability uses the stored extension. Jooble uses private file presence.
- A shared CV receipt establishes delivery only. The ATS does not import it, private analysis, general contact or booking data. No stage movement calls email, calendar or AI services.
- Candidate creation checks normalized email, phone digits of sufficient length and LinkedIn URL against accessible profiles including archives. Names alone do not trigger a match. Review suggested matches before linking. Links require explicit confirmation and preserve existing profile fields. There is no automatic merge. The source reference is unique. Original records remain unchanged.
- Manual retention runs through the selected UTC date. Linking caps the entire ATS profile and all its applications at the earliest applicable expiry. Edits cannot extend that deadline. Missing or revoked consent, unavailable sources and invalid privacy approval block associated profiles and applications. Check affected sources before acting on partial totals. Archiving retains history under the same deadline. Expiry or confirmed ATS erasure cascades to source links, application rows, stage history and candidate/application notes. For withdrawal, erase the ATS profile before removing source consent if possible. Follow the existing private erasure process for original submissions and backups. If a link is already blocked, authorized maintenance must handle early erasure in the private database with foreign keys enabled.
- Overview shows current non-archived recruitment records independently of the submission period. The first six stages through Offer count as active applications. Interviewing counts distinct candidates. Offers and placements count applications currently in Offer and Hired. Applications with archived parents leave the board and these counts. Closing a job does not change application stages.

## Regression checks

Run npm ci, npm run build -- --mode staging and node tests/operations.mjs. The latter runs tests/ats.mjs with a temporary private database, synthetic forms, Chrome and loopback PHP. It covers authorization, CSRF, migration repeatability, validation, linking and duplicates, profile edits, filters, pagination, application independence, drag and keyboard-compatible stage changes, stale writes, history, dashboard counts, archive, scheduled purge, foreign keys and mobile layout. Run python3 tests/cv-analysis.py --browser separately for the Jooble consent and private CV availability path with simulated providers. See [Operations](OPERATIONS.md) for the public regression suites. A green deployment confirms the workflow transfer. Live authentication, data permissions and cron execution require separate Hostinger verification.

Production remains disabled pending verified MFA, recovery and granular role controls.
