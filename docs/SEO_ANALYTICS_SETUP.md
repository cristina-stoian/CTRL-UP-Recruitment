# SEO and analytics setup

Production uses seven editorial landing pages in the sitemap. Vite adds social metadata, branded artwork and structured data to the HTML before React runs. Form, scheduler and privacy routes are excluded from indexing. External vacancies have no JobPosting markup. Keep the public route list in seo.config.js and public/sitemap.xml aligned.

## Environment and hosting

Build production with `npm run build` and staging with `npm run build -- --mode staging`. The develop workflow selects staging, which emits crawl denial and HTML noindex. Retain staging HTTP authentication. Configure Hostinger's root error document as `ErrorDocument 404 /404.html` and verify a missing path returns HTTP 404. Avoid a catch-all rewrite to the homepage.

Only https://ctrl-up.ro can use G-WD3LHP7SF7. Staging requires a different property and the optional Actions variable STAGING_GA4_MEASUREMENT_ID (local build variable VITE_STAGING_GA4_ID). Local environments cannot report. Check deployed CSP permits the same-origin metrics iframe, the direct tag script from www.googletagmanager.com and HTTPS connections to the required Google Analytics collection hosts inside that frame. Keep existing application security and staging access controls.

## Events

|Event|When recorded|
|---|---|
|hiring_request_submitted|Hiring request receives a backend reference|
|booking_completed|Create operation returns confirmed|
|contact_submitted|Contact endpoint returns a receipt|
|candidate_registered|Career Gallery assessment or Talent Network registration succeeds|
|resource_downloaded|Published ebook download starts. Currently all editions are marked unavailable|
|cv_analysis_completed|Valid analysis is returned|
|calculator_completed|First input change that alters the live estimate per calculator visit|
|job_outbound_clicked|External job ad link activated|
|linkedin_clicked|Company LinkedIn link activated|

In GA4 Admin → Events, mark the first three names as key events. If needed create each key event by its exact name before its first collection. Disable Enhanced Measurement for the stream, including automatic page views, outbound clicks, downloads, search and form interactions. Disable Google Signals, advertising features and user-provided data collection. Set property access and retention with the privacy owner.

## Verification and launch

- In a clean mobile browser, exercise Accept all, Reject optional and Manage preferences using the keyboard. Reopen Cookie Settings in the footer. Check that the dialog fits and focus stays inside while open.
- In DevTools Network, filter for gtag and collect. Before consent, after rejection, and after withdrawal, new actions should produce zero Google requests. On withdrawal inspect accessible first-party GA cookies. Refresh and verify the preference persists.
- With separate staging GA enabled, use Realtime and, with a Google Analytics debugger enabled for that test session, DebugView. Confirm one page view per eligible document and one event per successful operation. Check failure, retry and management links. Inspect outgoing payloads for query strings, tokens, form values and financial inputs. Confirm staging uses its own ID.
- Keep existing Search Console DNS ownership. After production launch, verify HTTPS canonicals and 404 responses, validate rich results, then submit https://ctrl-up.ro/sitemap.xml in Search Console. In GA4 Admin → Product links → Search Console links, connect the verified domain property to the production web stream with the appropriate owner/editor permissions.
