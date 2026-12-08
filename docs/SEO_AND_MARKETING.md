# SEO and marketing

## What ships

The 13 English HTML entry points include static metadata. [The sitemap](../public/sitemap.xml) lists the home URL and the twelve `.html` routes. Check title, description, canonical URL, language and Open Graph fields in the **built HTML** after changes, including conversion forms. Body content is rendered by React.

[The public robots file](../public/robots.txt) permits production crawling and restricts selected paths. The current public ZIP contains those production rules. For staging use access control and the [development robots file](../robots-development.txt); verify the actual served headers and file before sharing the preview. Robots directives alone cannot protect private data or guarantee removal from search results. The production file advertises `sitemap-jobs.xml`, which is absent from the package. Resolve this discrepancy before submitting sitemaps.

## Page intent

| Pages | Audience and primary intent |
| --- | --- |
| Home, About Us | CtrlUp brand, technical recruitment in Romania, company identity |
| For Companies, Our Approach | IT recruitment services, technical screening and specialist hiring methodology |
| Hiring Request, Commercial Proposal, Partnership, Book a Call | Employer enquiries and the appropriate next step |
| For Candidates, Talent Network | IT jobs in Romania, technical careers and candidate registration |
| Resources | Practical CV, interview and career guidance |
| Contact, Privacy | Navigational and trust information |

Use the [original keyword map](archive/SEO_KEYWORD_MAP.md) for supporting phrases and Romanian-language research. Its ranking targets are planning assumptions. Measure actual queries, impressions and qualified enquiries in Search Console and approved reporting before revising priorities.

## Outstanding work

- Confirm the canonical host, HTTPS redirects, sitemap responses and production indexing decision. Verify Search Console ownership before submitting the live sitemap.
- Prepare branded 1200×630 sharing artwork, `og:image`, Twitter card metadata and suitable favicon fallbacks. Validate previews for the public entry points.
- Review Organization, Service and WebPage structured data against verified company information. Validate any future job markup against the underlying listing and display rights.
- Obtain approval for analytics and consent handling before enabling tags. Suggested measurement covers hiring enquiries, bookings, candidate interest and resource downloads. Exclude form values, CVs, scores and contact details from analytics.
- The archived SEO environment guide contains proposed Search Console, GA4 and marketing settings. Verify each integration and consent behaviour in the built site before relying on a variable.
