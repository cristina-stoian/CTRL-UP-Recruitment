# CTRL-UP Recruitment — Website V1

React + Vite, multi-page website, all visitor-facing content in English. Original colour palette (orange #f5821f, cream #fffaf1, black #111111) extended with pastel sticky-note accents. No shopping cart, checkout, payments, simulated CV scans or user accounts.

## Run locally (Node.js 22 recommended)

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). Edit `src/content.js` for the services, specialisations and method; `src/config.js` for contact details and book availability; `src/main.jsx` for components and page content; `src/styles.css` for the design.

## Build and publish on Hostinger

```sh
npm run build
npm run preview
```

Upload the **contents** of `dist/` (not the folder itself) to the domain's public web directory, normally `public_html`. Back up the existing website first. The multi-page build produces independent HTML entry points, so a React Router rewrite is not needed. The project assumes deployment at the domain root. Remove old storefront links and payment integrations; retain access to historical customer/refund support as appropriate. Do not delete historical transaction records. No deployment has been performed here.

Run `npm run dev:php` alongside Vite to use the submission endpoints locally. See the [recruitment forms and booking setup](server/README.md#recruitment-enquiries-and-introductory-calls) for SMTP, private storage, retention and calendar configuration.

See the [CV analyser setup](server/README.md) for private Claude and SMTP configuration and deployment.

See the [Career Gallery setup](server/CAREER-GALLERY.md) for Jooble Romania, private candidate registration, and the local and production checks.

## Before going live

- Confirm the public company LinkedIn URL in `src/config.js`. No personal founder profiles are published in V1.
- Supply the original PDF and any translated editions. Put them into `public/resources/ebooks/`, then set each corresponding `available` value to `true` in `src/config.js`. The resource page will then offer direct free downloads without registration. All editions are currently marked unavailable; the cover is illustrative, not the actual ebook file.
- Confirm the site mailbox receives recruitment notifications and the maintenance job processes pending deliveries.
- Replace the preliminary privacy information page with a reviewed, complete privacy notice (legal entity, controller contact, purposes, legal bases, recipients, retention, rights and relevant transfers). Review any recruitment authorisation/accreditation and legal requirements before commencing services.
- Verify public service claims, company identity, and any future founder information before launch. No fictional client logos, testimonials, vacancies or results are included.
- Test navigation, responsive display, contact delivery, PDF downloads and accessibility on your own machine before publishing.

## Pages

Home, For Companies, For Candidates, Our Approach, About Us, Resources, Contact, Privacy information, Hiring Request, Commercial Proposal, Recruitment Partnership, Talent Network and Book a Call. All use shared React components and the same stylesheet. Vite bundles each HTML entry point into static hosting-compatible assets.
