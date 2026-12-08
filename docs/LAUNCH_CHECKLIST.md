# Launch checklist

Use this list for release decisions and dated test results. A locally prepared Hostinger package still requires hosting configuration and live verification.

## Release gates

- [ ] Verify public legal identity, company LinkedIn, contact mailbox and service claims. Supply approved Romanian, English and Spanish PDFs under `public/resources/ebooks/corporate-guide-{ro,en,es}.pdf` and enable only the available editions in `src/config.js`.
- [ ] Complete [privacy sign-off](PRIVACY_AND_GDPR.md) before enabling candidate data storage. Verify consent defaults, optional sharing, receipt references, retention, withdrawal and employer approval procedures.
- [ ] Confirm the regional Jooble key, display terms, cache interval, production host access and shared quota ledger. Test gallery lookup and candidate registration independently.
- [ ] Provision the approved Anthropic model/key and SMTP mailbox. Test analysis-only, optional sharing, repeat uploads and SMTP failure with synthetic PDFs.
- [ ] Configure the Cal.com event, signed webhook, host calendar and conferencing. Verify conflict prevention, invitation receipt, cancellation and rescheduling in the actual calendar.
- [ ] Complete the [deployment and rollback checks](DEPLOYMENT.md), including private path permissions, PHP extensions, hidden rewrite rules, backups, maintenance and staging access.
- [ ] Check the [SEO release items](SEO_AND_MARKETING.md) before opening indexing or enabling marketing tags.

## Smoke tests

1. Run `node --test tests/recruitment-cost.test.js` and `php tests/career-gallery.test.php`. For an application release run `npm run build` and lint the PHP handlers with `find public/api -name '*.php' -exec php -l {} \;`.
2. Load all 13 HTML routes on staging. Check navigation, mobile layout, keyboard focus, reduced motion and resource availability.
3. Check `GET /api/jobs?category=all`, `GET /api/booking.php` and `GET /api/privacy.php`. Validate both enabled and disabled states. Submit synthetic forms through the browser and verify the resulting reference, internal delivery and any queued retry.
4. Verify that private files cannot be fetched from the public host. Test the public ZIP integrity and documentation exclusions. Exercise expiry and rollback on a staging copy.

## Recorded evidence

| Scope | Recorded result | Limit |
| --- | --- | --- |
| Local verification, 8 Dec 2026 | Recruitment cost tests passed (5/5). Career Gallery cache, quota, provider and candidate profile tests passed with synthetic fixtures. Active documentation links resolved. The public ZIP passed its integrity check and contained no project documentation. | These checks did not contact live providers or exercise Hostinger. |
| Hostinger package, 8 Dec 2026 | Prior report recorded a successful Vite build (87 modules, 634 ms), 13 public pages and syntax checks on 10 named PHP files. | Packaging evidence only. Hostinger upload, credentials, cron and live delivery still require verification. [Original report](archive/deployment-corrected/VERIFICATION_REPORT.txt) |
| Direct Google booking prototype | 34/34 mocked integration checks and 14/15 endpoint checks, with one network-dependent check reported as flaky. A separate setup run reported 14/15 because environment values were missing. | The shipped booking handler uses Cal.com. Real OAuth, Meet, reminders and mail were not established by these runs. [Booking report](archive/BOOKING_IMPLEMENTATION_SUMMARY.md) · [Setup report](archive/FINAL_DELIVERABLES.md) |
| Security framework prototype | 49/49 framework and 37/37 endpoint-pattern checks were reported. | Historical harness results. The common security module referenced by those scripts is absent in this package. [Original results](archive/SECURITY_IMPLEMENTATION.md) |

Keep provider credentials, personal data and private submission references out of this record.
