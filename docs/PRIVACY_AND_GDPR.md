# Privacy and candidate data

## Release approval

The reviewed policy, the interface and PHP must use the same [consent wording version](../src/privacy-terms.json). Vite emits it as `api/privacy-terms.json`. Keep a restricted dated copy of each approved version. Update the version for material changes and release the frontend and backend together.

The controller must confirm its registered name, postal address and contact, purposes and lawful bases, recipients, retention schedules, rights and any applicable DPO details. Review Hostinger, Anthropic, Jooble, Cal.com, fonts and connected Google services for the actual deployment, including processing locations and transfer safeguards. In private `privacy_policy`, set `controller`, `address`, `hosting`, `transfers`, `provider_retention`, the reviewed `effective_date` and matching `approved_version`. Only enter information suitable for public disclosure. Enable `candidate_privacy_approved` after operator approval of the notice, storage, access and deletion procedures.

## Data handling by purpose

| Flow | Retention and disclosure |
| --- | --- |
| CV analysis | Candidate consents to sending the PDF to Anthropic for feedback. PHP removes its temporary upload. Scores are advisory and must never be used for automated selection or rejection. |
| Optional CV sharing | Separate, initially unchecked consent permits sending the PDF to the CtrlUp mailbox. Exclude the score. A private ledger records purpose, wording, reference, expiry and delivery state. A keyed fingerprint prevents duplicate sends during the retention period. Check uncertain delivery by reference before retrying. |
| Career Gallery | Applying requests a CtrlUp suitability assessment. Store the PDF and profile for the configured assessment period. Optional future contact has its own consent and expiry, up to 12 months. |
| Talent Network | Record the selected retention period and the applicable consent version. Respect the shorter period selected by the candidate. |
| Business, contact and booking enquiries | Store the reference, classification, source, timestamp and details. Set the reviewed `enquiry_retention_days`. Review the handling of legacy records without expiry before running maintenance. |

App deletion covers only app-managed records. Set separate expiry procedures for email attachments, provider copies, downloads, logs and backups. Test deletion with disposable records using the [scheduled jobs](DEPLOYMENT.md#scheduled-work).

## Requests and employer disclosures

Receive requests at **contact@ctrl-up.ro**. Record date, scope, responsible person, deadline and outcome privately. Verify identity through an established channel. Use the reference to locate gallery files, SQLite records, email and provider records. Track the ordinary one-month response deadline and have the controller review any extension.

For access or portability, prepare an appropriate private export and redact other people's data. Deliver it through a verified channel. For correction, update the authoritative record and inform relevant recipients. For withdrawal of future contact, stop matching, clear future-contact eligibility and restore gallery expiry to the assessment deadline. Remove already-expired records. For Talent Network withdrawal, remove the corresponding submission and document. Record minimal completion evidence and ensure restored backups honour erasure decisions.

Before sending a profile to an employer, obtain and record affirmative approval for the specific employer, role and document version. Recheck scope and withdrawal immediately before sending. Log the recipient and date. General intake and future-contact consent do not grant this approval. The [archived operator procedure](archive/server/PRIVACY-OPERATIONS.md) includes field-level withdrawal details.
