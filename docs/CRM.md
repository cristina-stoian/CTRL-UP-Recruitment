# CTRL-UP Operations · Phase 3 CRM

## Staging setup

No additional configuration keys, accounts, databases or cron schedules are needed. Keep the existing private staging configuration, Basic Auth files, administrator, sessions, ATS database and public retention jobs. The develop deployment updates the admin frontend, PHP helpers and private purge-ats.php. Production access remains disabled. Use only synthetic records on staging.

1. Check that the existing backup is current. Confirm PHP 8.3, PDO SQLite, SQLite3, mbstring and SQLite JSON functions are available. Keep the existing staging data directory owner-only (0700) and operations-staging.sqlite private (0600).
2. Sign in through the existing staging protection at https://staging.ctrl-up.ro/admin/ and open Companies. The first successful authenticated CRM request, including Overview metrics, runs the additive CRM migration inside the private staging database. No separate SQL import, name matching or administrator provisioning is required.
3. In the staging SSH account check the installed version, foreign keys and cleanup script.

```sh
cd /home/u363815104/domains/staging.ctrl-up.ro
php -l purge-ats.php
php -r '$c=require "ctrlup-config.php"; $f=realpath($c["data_dir"]."/operations-staging.sqlite"); if (!$f) exit(1); $db=new PDO("sqlite:".$f); echo "JSON support ",$db->query("SELECT json_valid(123)")->fetchColumn(),PHP_EOL,"CRM version ",$db->query("SELECT MAX(version) FROM crm_migrations")->fetchColumn(),PHP_EOL,"Foreign key violations ",count($db->query("PRAGMA foreign_key_check")->fetchAll()),PHP_EOL;'
```

Expect JSON support 1, CRM version 1 and zero foreign key violations. A missing migration table before the first authenticated CRM request is expected.

4. Keep the existing hourly hPanel job from [ATS setup](ATS.md) unchanged. Check its next output for both ATS and CRM cleanup counts. If the job was never configured, use minutes 0 and all other schedule fields * with the same command below. Substitute the absolute CLI path reported by command -v php when needed. This command deletes expired records.

```sh
php /home/u363815104/domains/staging.ctrl-up.ro/purge-ats.php /home/u363815104/domains/staging.ctrl-up.ro
```

5. Verify an existing job retains its original company name, add a synthetic company and two opportunities, refresh and check the pipeline totals. Confirm logout. If rollback is needed, disable Operations using the existing private flag, deploy the previous reviewed staging revision and keep the database intact. Preserve the compatible private cleanup script and schema helpers for any retained records. Never restore an older backup over newer erasure decisions.

## Using the workspace

- **Companies** supports search, relationship, industry, location and owner filters, sortable columns and 15 records per page. Open a row for its contacts, opportunities, linked internal jobs, recruitment counts, notes, enquiry references and timeline. Archiving excludes that company and its related records from active CRM views and metrics. The archived filter keeps history accessible. It does not change any ATS stage or close a job.
- **Contacts** requires a company, name, role, source, documented purpose and explicit retention date. Record preferences before any manual interaction. Only one primary designation is allowed per company. Clear the previous designation before switching. Opt-out suppresses the contact's follow-ups and those assigned to that person. Clearing an opt-out requires confirmation of renewed permission. It does not restore old reminders. A company reminder does not authorize contact with an opted-out person.
- **Inbox** accepts company general contacts, hiring requests, proposals and partnerships from the existing business enquiries database. Create a prospect or explicitly select and link an existing company. Then enter or review the opportunity name and requirement and confirm creation. This optional step creates a New Lead. A source may be linked once and may originate at most one opportunity. Additional opportunities can be created through the company or pipeline. Source lookup uses the original reference and checks expiry server-side. Only business name, website, industry, size, source category and relevant service or vacancy fields are used when present. There is no automatic import of sender identity, contact details, files or messages.
- **Sales Pipeline** supports multiple opportunities per company. Open a card for details, edits and stage history. Drag a card or use its selector. Won and Lost require a reason and confirmation. A stage transition leaves the company relationship unchanged. Closing probability is optional and does not weight the estimates. Open estimates are summed separately by three-letter currency code with up to two decimals. There is no exchange rate, invoice or realized revenue calculation.
- **Follow-ups** appear below the board across active companies, contacts and open opportunities. Dates before today in UTC are overdue. Today and later are upcoming. Change or clear the record's date to reschedule or finish the reminder. Filters apply to cards and estimated totals. The follow-up list remains global.
- **Activity** records manual calls, emails, meetings, notes and follow-ups at server time with the signed-in actor. Calls, emails and meetings on a company or contact set its last interaction date. Activity logging has no delivery, calendar or contract side effects. Keep personal information in the applicable contact record and contact activity only. Keep company, opportunity, job and decision text business-only.
- **Job orders** can be created from a company or opportunity using the ATS editor with the company name fixed. Explicit linking preserves the existing order's name and stored company text. An existing link cannot be overwritten. Manage applications and candidate details in Recruitment. The CRM projection contains job summaries and aggregate application and hire counts only. Unavailable candidate permissions can make counts incomplete. Jooble listings remain separate.

## Storage, access and lifecycle

The same staging-only POST /api/admin/index.php authenticates the admin role and checks the session, exact origin and CSRF token for the crm action. The service uses private SQLite transactions, prepared statements, server validation and revision checks. Refresh after a conflict. The account owner is a label, not a permission grant. No public API exposes the CRM. Lists and filters operate on an authorized browser snapshot. Refresh for other operators' changes and benchmark larger datasets before scaling.

| Entity | Purpose |
| --- | --- |
| crm_migrations | Independent CRM schema version. Version 1 adds tables without replacing Phase 1 or ATS tables. |
| crm_companies, crm_contacts | Business identities, ownership, retention, purpose and preferences. Company identifiers include normalized tax ID, website host and LinkedIn path. Contacts use normalized email, phone digits of sufficient length and LinkedIn path. Matching company names prompt a separate identity check. Names never cause an automatic merge. |
| crm_opportunities, crm_history | Independent company opportunities, optional same-company contact, estimates and actor-stamped transitions. |
| crm_jobs | Foreign keys to ATS job, CRM company and optional opportunity. The same transaction sets ats_jobs.company_ref. Candidate deletion has no cascade to CRM. |
| crm_sources | Unique reference, category, company, optional opportunity and original expiry. Original submissions stay intact. |
| crm_activities | Entity-specific activity details with actor, timestamp and expiry. |
| crm_events | Record ID, event type, actor and UTC time. No form bodies, decision reasons, contact details or credentials in the audit payload. |

Contact retention runs through the selected UTC day and cannot be extended by editing. Erase contact removes the record and its contact activities, clears linked opportunity contact references and follow-up dates, and retains independent commercial history. The existing enquiry_retention_days setting bounds activity retention, with an earlier contact deadline taking precedence. Confirm that setting is appropriate for commercial activity before operational use. Successful CRM requests and the existing hourly cleanup remove expired contacts, activities and enquiry links. Corporate profiles and opportunities remain independent after their original reference expires. Apply the existing separate process to original submissions, backups and any personal information entered incorrectly in business-only fields.

## Verification

Run the staging build, then node tests/operations.mjs. It invokes tests/ats.mjs and tests/crm.mjs with a temporary database and synthetic public submissions. CI runs these suites after building. Run python3 tests/cv-analysis.py --browser separately for mocked provider integrations. See [Operations](OPERATIONS.md) for public regression commands. A successful Actions transfer confirms deployment only. Authenticated Hostinger checks and hPanel cron output require separate verification.
