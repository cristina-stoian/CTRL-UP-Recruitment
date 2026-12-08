# Security operations

## Public and private boundaries

Publish only the staged site described in [Deployment](DEPLOYMENT.md). Restrict access to PHP credentials, Composer packages, upload temp files, queues, SQLite databases, CVs and backups to the relevant service account and authorised operators. Use a private config override for local testing. Credentials pasted into support channels or committed to history should be rotated with the provider. Keep production credentials and personal data out of test fixtures and logs.

The PHP helpers validate the location of configuration and storage relative to the document root. Configure exact origins for the forms. Test rejection of unexpected origins, disallowed methods, invalid fields, oversized requests and stale consent versions per route. Return generic public errors. Use a reference and sanitised reason for operational troubleshooting.

## Controls in the shipped handlers

| Surface | Controls to verify |
| --- | --- |
| Enquiries | Schema-driven validation, honeypot, quotas, restricted attachment fields, private SQLite storage and queued mail |
| CV analysis | Upload validation, PDF signature, MIME, EOF and content checks, analysis consent and separate daily analysis/sharing quotas |
| Gallery intake | Server-side enablement and privacy gates, approved origins, valid opportunity, PDF limit, private storage and expiry |
| Cal.com | Bounded request body, HMAC-SHA256 verification, supported event types and deduplication by booking event |
| External services | Server-side credentials, shared gallery quota ledger and bounded cache lifetime |

The analyser checks raw PDF bytes for names including JavaScript, embedded files and encryption. Ordinary PDFs have previously been reported as rejected. Verify clean Word, Canva and Adobe exports alongside rejection fixtures before treating that issue as resolved. Restrict diagnostic output to a reason code and reference. Keep original files and bytes out of logs.

## Historical framework and current coverage

The security reports describe a common validation loader, SQLite rate limits, honeypots, submission timing, idempotency, Turnstile, upload validation and structured logging. Several test scripts reference a generated `dist/api/security.php`; that module is absent from the current public source and package. Values in the security section of `.env.example` do not establish that a given endpoint consumes them.

Review the actual [public handlers](../public/api/) when assessing coverage. Before enabling any additional framework controls, restore their source and test the integration through the production entry points. Historical counts and the outstanding verification are in the [launch checklist](LAUNCH_CHECKLIST.md).
