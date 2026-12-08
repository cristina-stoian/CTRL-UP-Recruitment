# CTRL-UP Recruitment

A React and Vite multi-page site for a Romanian technology recruitment consultancy. PHP handles enquiries, bookings, the Career Gallery and candidate-facing CV analysis. Public pages use English copy.

## Local development

Use Node.js 22 and install the locked dependencies with `npm ci`. Start `npm run dev` and `npm run dev:php` in separate terminals. Open the URL printed by Vite (normally `http://localhost:5173`). Vite proxies `/api` to PHP on port 8787. Set `CTRLUP_PHP_ORIGIN` for a different backend. Use private test configuration and synthetic submissions.

Edit shared copy in `src/content.js`, contact details and ebook availability in `src/config.js`, page composition in `src/main.jsx` and styles in `src/styles.css` and the component stylesheets. HTML entry points own page metadata. Public PHP handlers live in `public/api/`. Private setup templates, CLI maintenance and Composer dependencies live in `server/`.

## Documentation

| Guide | Use it for |
| --- | --- |
| [Deployment](docs/DEPLOYMENT.md) | Build, Hostinger layout, maintenance and rollback |
| [Integrations](docs/INTEGRATIONS.md) | SMTP, Claude, Jooble, registration and Cal.com |
| [Security](docs/SECURITY.md) | Secrets, upload controls, quotas and verification gaps |
| [Privacy and GDPR](docs/PRIVACY_AND_GDPR.md) | Consent, retention, rights requests and employer disclosure |
| [SEO and marketing](docs/SEO_AND_MARKETING.md) | Indexing, metadata, keyword targets and outstanding work |
| [Launch checklist](docs/LAUNCH_CHECKLIST.md) | Release decisions, smoke tests and historical test results |

Update the relevant guide when implementation changes. Record new test evidence or outstanding launch issues in the checklist. The [archive](docs/archive/) preserves earlier reports and examples in their original directory structure. Use the active guides for current procedures.
