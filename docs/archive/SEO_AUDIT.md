# SEO Audit Report - CTRL-UP Recruitment

**Date:** December 8, 2024  
**Status:** Development Environment  
**Next Review:** After Phase 1 implementation  

---

## Executive Summary

The CTRL-UP website has a solid metadata foundation with unique, meaningful titles and descriptions on all public pages. However, there are **critical technical issues** that must be addressed before launch:

**Critical Issues:**
1. ⚠️ **Client-side rendering** - All page content is rendered by JavaScript; crawlers see empty pages
2. ⚠️ **Incomplete sitemap** - Missing 5 HTML pages; no lastmod dates
3. ⚠️ **Weak robots.txt** - Does not exclude `/api/`, `/server/`, or `/ctrlup-data/`
4. ⚠️ **Missing Open Graph images** - No social sharing images configured
5. ⚠️ **No structured data** - No JSON-LD markup for Organization, Services, or WebPages

**Medium Priority:**
- Form pages (booking, hiring-request, etc.) need differentiated titles/descriptions
- Favicon missing PNG/ICO fallback
- E-book PDF links may be broken (marked as unavailable)
- No Google Analytics integration yet

**Low Priority:**
- Some query-string variants not canonicalised
- Favicon theme-color should match design system
- Accessibility enhancements possible

---

## 1. Public Pages & Routes

### Confirmed Public Pages

| Page | Route | File | Indexable | In Sitemap | Notes |
|------|-------|------|-----------|-----------|-------|
| Homepage | `/` | `index.html` | ✓ | ✓ | Canonical: `/` (no `.html`) |
| For Companies | `/companies` | `companies.html` | ✓ | ✓ | B2B landing page |
| For Candidates | `/candidates` | `candidates.html` | ✓ | ✓ | Candidate landing page |
| Our Approach | `/approach` | `approach.html` | ✓ | ✓ | Methodology/Six-step process |
| About Us | `/about` | `about.html` | ✓ | ✓ | Company story, values, team |
| Resources | `/resources` | `resources.html` | ✓ | ✓ | Educational content hub |
| Contact | `/contact` | `contact.html` | ✓ | ✓ | Contact form (generic) |
| Privacy Policy | `/privacy` | `privacy.html` | ✓ | ✓ | Legal/privacy |
| Talent Network | `/talent-network` | `talent-network.html` | ✓ | ✗ | **MISSING FROM SITEMAP** |
| Book a Call | `/book-a-call` | `book-a-call.html` | ✓ | ✗ | **MISSING FROM SITEMAP** |
| Hiring Request | `/hiring-request` | `hiring-request.html` | ✓ | ✗ | **MISSING FROM SITEMAP** |
| Commercial Proposal | `/request-proposal` | `request-proposal.html` | ✓ | ✗ | **MISSING FROM SITEMAP** |
| Partnership | `/partnership` | `partnership.html` | ✓ | ✗ | **MISSING FROM SITEMAP** |
| Job Board | `/jobs` | - | ✗ | - | Not a standalone page; links to external job search |
| CV Analyser | `/cv-analyser` | - | ✗ | - | Form on homepage; no standalone landing page yet |
| Career Specialisations | `/careers/*` | - | ✗ | - | Sections on homepage; no individual pages |

**Key Findings:**
- 13 HTML pages total; **8 currently in sitemap, 5 missing**
- Form pages (booking, hiring request, proposal, partnership) have minimal differentiation
- Job board and CV Analyser are features, not pages
- Career specialisations are homepage sections, not individual pages
- All pages use client-side React rendering (see Critical Issue #1)

---

## 2. Page Metadata Analysis

### Title & Meta Description Inventory

#### Homepage
- **Title:** `Technical Recruitment | CTRL-UP`
- **Meta Description:** `Technical recruitment built by IT professionals. Designed for better hiring.`
- **Canonical:** `https://ctrl-up.ro/`
- **Status:** ✓ Unique, appropriate, keyword-rich

#### For Companies
- **Title:** `For Companies | CTRL-UP`
- **Meta Description:** `Technical recruitment, assessment and hiring support for businesses.`
- **Canonical:** `https://ctrl-up.ro/companies.html`
- **Status:** ✓ Unique, B2B-focused, action-oriented

#### For Candidates
- **Title:** `For Candidates | CTRL-UP`
- **Meta Description:** `Explore career opportunities and join the CTRL-UP talent network.`
- **Canonical:** `https://ctrl-up.ro/candidates.html`
- **Status:** ✓ Unique, candidate-focused

#### Our Approach
- **Title:** `Our Approach | CTRL-UP`
- **Meta Description:** `Discover our six-step technical recruitment method.`
- **Canonical:** `https://ctrl-up.ro/approach.html`
- **Status:** ✓ Unique, descriptive of content

#### About Us
- **Title:** `About Us | CTRL-UP`
- **Meta Description:** `Recruitment built on industry experience, clarity and human potential.`
- **Canonical:** `https://ctrl-up.ro/about.html`
- **Status:** ✓ Unique, reflects brand values

#### Resources
- **Title:** `Free Career Resources | CTRL-UP`
- **Meta Description:** `Explore our corporate communication guide and free career resources.`
- **Canonical:** `https://ctrl-up.ro/resources.html`
- **Status:** ✓ Unique, keyword-rich (mentions "free", "career resources")

#### Contact
- **Title:** `Contact | CTRL-UP`
- **Meta Description:** `Discuss your hiring needs or get in touch about career opportunities.`
- **Canonical:** `https://ctrl-up.ro/contact.html`
- **Status:** ✓ Unique, dual-audience

#### Privacy Policy
- **Title:** `Privacy Policy | CTRL-UP`
- **Meta Description:** `Privacy Policy | CTRL-UP`
- **Canonical:** `https://ctrl-up.ro/privacy.html`
- **Status:** ⚠️ Description duplicates title; should be more descriptive

#### Talent Network
- **Title:** `Join our Talent Network | CTRL-UP`
- **Meta Description:** `Join our Talent Network with CTRL-UP.`
- **Canonical:** `https://ctrl-up.ro/talent-network.html`
- **Status:** ⚠️ Description is weak/thin (mostly title repetition); missing from sitemap

#### Book a Call
- **Title:** `Book a Call | CTRL-UP`
- **Meta Description:** `Book a Call with CTRL-UP.`
- **Canonical:** `https://ctrl-up.ro/book-a-call.html`
- **Status:** ⚠️ Description is thin; forms page should guide intent

#### Hiring Request
- **Title:** `Hiring Request | CTRL-UP`
- **Meta Description:** `Hiring Request | CTRL-UP`
- **Canonical:** `https://ctrl-up.ro/hiring-request.html`
- **Status:** ⚠️ Description duplicates title; missing from sitemap

#### Request Proposal
- **Title:** `Request a Proposal | CTRL-UP`
- **Meta Description:** `Request a Proposal | CTRL-UP`
- **Canonical:** `https://ctrl-up.ro/request-proposal.html`
- **Status:** ⚠️ Description duplicates title; missing from sitemap

#### Partnership
- **Title:** `Partnership | CTRL-UP`
- **Meta Description:** `Partnership with CTRL-UP.`
- **Canonical:** `https://ctrl-up.ro/partnership.html`
- **Status:** ⚠️ Description is thin; missing from sitemap

### Open Graph & Social Sharing

**Current Status:** ⚠️ Partially implemented
- **og:title** - Present on all pages ✓
- **og:description** - Present on all pages ✓
- **og:type** - Set to `website` on all pages ✓
- **og:url** - Present on all pages ✓
- **og:image** - ✗ **MISSING ON ALL PAGES**
- **og:site_name** - ✗ **MISSING ON ALL PAGES**
- **twitter:card** - ✗ **MISSING ON ALL PAGES**
- **og:locale** - ✗ **MISSING ON ALL PAGES**
- **og:image:width / og:image:height** - ✗ Not specified

**Recommendation:** Create branded social images (1200×630px) and add `og:image`, `twitter:card`, and `og:site_name` to all pages.

### Structured Data

**Current Status:** ✗ **NONE IMPLEMENTED**

Missing JSON-LD markup for:
- Organization (company info, logo, contact, services)
- WebSite (site-level schema)
- WebPage (page-level metadata for each page)
- BreadcrumbList (navigation hierarchy)
- Service (recruitment services description)
- Article/BlogPosting (for resource hub content)
- FAQPage (if FAQ section is added)
- JobPosting (only if individual job pages are created)

**Recommendation:** Implement JSON-LD for Organization and WebSite globally; add WebPage markup to each page.

### Favicon & Brand Assets

**Current Status:** Partial
- **favicon.svg** - Present ✓
- **favicon.ico** - ✗ **Missing**
- **apple-touch-icon** - ✗ **Missing**
- **theme-color** - Present: `#fffaf1` ✓
- **manifest.json** - ✗ **Not found**

**Recommendation:** Add PNG favicon and apple-touch-icon for broader device support.

---

## 3. Technical SEO Issues

### Critical Issues

#### Issue #1: Client-Side Rendering (Critical)
**Problem:** All page content is rendered by React on the client side. The HTML shells contain only:
```html
<div id="root"></div>
<script type="module" src="/src/main.jsx"></script>
```

**Impact:**
- Search engines that don't execute JavaScript see empty pages with just the `<title>` and `<meta>` tags
- Google now executes JavaScript, but other crawlers (Bing, DuckDuckGo, some social crawlers) may not
- Core Web Vitals affected by JavaScript execution time
- Mobile-first crawlers may struggle

**Current Implementation:** `src/main.jsx` renders:
- Page content
- Headings (H1, H2, H3)
- Internal links
- Body text
- Images with alt text

**Solution Options:**
1. **Static HTML pre-rendering** (recommended for this site): Generate static HTML for each page at build time
2. **Server-side rendering (SSR):** Render on the server (more complex, not needed for static content)
3. **Hybrid:** Pre-render public pages, keep dynamic parts client-side

**Recommendation for Phase 2:** Implement static pre-rendering or server-side rendering to ensure crawlers see full page content on initial HTML response.

#### Issue #2: Incomplete Sitemap (Medium-High)
**Current sitemap.xml (8 URLs):**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://ctrl-up.ro/</loc>
  </url>
  <url>
    <loc>https://ctrl-up.ro/companies.html</loc>
  </url>
  ... (6 more URLs)
</urlset>
```

**Missing URLs:**
- `/talent-network.html`
- `/hiring-request.html`
- `/book-a-call.html`
- `/request-proposal.html`
- `/partnership.html`

**Missing Attributes:**
- `<lastmod>` dates on all URLs
- `<priority>` values
- `<changefreq>` on any URL

**Solution:** Update sitemap to include all 13 public pages with lastmod and priority.

#### Issue #3: Weak robots.txt (Medium-High)
**Current robots.txt:**
```
User-agent: *
Allow: /

Sitemap: https://ctrl-up.ro/sitemap.xml
```

**Problems:**
- Does not exclude `/api/*` (PHP endpoints that should not be indexed)
- Does not exclude `/ctrlup-data/` (private data directory, if web-accessible)
- Does not exclude `/server/*` (backend files)
- Does not exclude `/dist/*` (build artifacts)
- Does not exclude `/node_modules/`
- Allows crawling of query string variants (`?type=company`, `?type=candidate`)

**Solution:** Implement comprehensive robots.txt with:
- Disallow rules for private/admin paths
- Disallow query-string duplicates
- Specific crawl delays/rules for different user agents
- Development vs production separation

#### Issue #4: No Open Graph Images (Medium)
**Problem:** No `og:image` on any page
- LinkedIn, Twitter, Facebook previews will not show branded images
- Social sharing looks unprofessional
- Missed branding opportunity

**Solution:** Create branded social images and add to all pages.

#### Issue #5: No Structured Data (Medium)
**Problem:** No JSON-LD schema markup
- Rich results not available (no company card, services list, etc.)
- Search engines must infer page meaning
- FAQ schema, event schema, job posting schema not available

**Solution:** Add Organization, WebSite, and Service structured data.

### Medium-Priority Issues

#### Issue #6: Form Pages Need Differentiation
**Current State:**
- `Hiring Request` title duplicates description
- `Book a Call` description: "Book a Call with CTRL-UP." (thin)
- `Request Proposal` description duplicates title
- `Partnership` description: "Partnership with CTRL-UP." (thin)
- These pages' purposes are not clear from metadata

**Solution:** Differentiate titles and descriptions to reflect actual purpose:
- Hiring Request → "Tell us your technical hiring needs"
- Book a Call → "Schedule an introductory call with CTRL-UP"
- Request Proposal → "Get a custom recruitment proposal"
- Partnership → "Explore long-term partnership opportunities"

#### Issue #7: Favicon Fallback (Low-Medium)
**Current:** Only SVG favicon
- Older browsers, some devices don't support SVG favicon
- Apple devices need `apple-touch-icon`
- Windows needs `.ico` file

**Solution:** Add PNG and ICO fallbacks.

#### Issue #8: E-book Links Possibly Broken (Low-Medium)
**Current:** `src/config.js` has ebook entries with `available: false`
- E-books: "Corporate Communication", "Technical Interviewing", "Network Engineer Roadmap"
- Links in `Resources` page may point to missing PDFs
- If links return 404, bad user experience and potential crawl errors

**Solution:** Confirm e-book files exist or disable links.

#### Issue #9: Privacy Policy Description (Low)
**Current:** Description duplicates title: "Privacy Policy | CTRL-UP"

**Solution:** Write actual description: "CTRL-UP's privacy policy and how we handle candidate and recruiter data"

---

## 4. Canonical URLs

### Current Implementation
- All pages have `<link rel="canonical">` tags
- Homepage canonical: `https://ctrl-up.ro/` (no `.html`)
- Other pages: `https://ctrl-up.ro/{page}.html`

### Issues
- **Homepage inconsistency:** Canonical is `/`, but other pages use `/page.html`
  - Actually okay because navigation uses `/page.html` links and canonicals match navigation
  - Consistent canonicalisation recommended

- **Query string handling:** Contact form uses `?type=company` and `?type=candidate` variants
  - Canonicals on the base `/contact.html` correctly point to the base URL (no query string)
  - This is correct; prevents duplicate indexation of variants

### Recommendation
Consider standardizing to either:
- `/` for homepage, `/companies/` for other pages (trailing slash)
- `/` for homepage, `/companies.html` for other pages (current, fine)
- `/index.html` for homepage, `/companies.html` for other pages (consistent, but less common)

**Current approach is acceptable; no changes required unless redirects are desired.**

---

## 5. Robots.txt & Development Indexing Control

### Current Production robots.txt
```
User-agent: *
Allow: /

Sitemap: https://ctrl-up.ro/sitemap.xml
```

### Issues
1. **No disallows** - Should exclude `/api/`, `/server/`, `/ctrlup-data/`, etc.
2. **No development protection** - Same robots.txt used in dev/staging
3. **Query strings not controlled** - `?type=`, `?ref=` variants crawlable
4. **Bad bots not blocked** - Aggressive crawlers (Ahrefs, Semrush, MJ12bot) not targeted

### Recommendation for Production
See updated robots.txt provided in Phase 1 deliverables.

### Recommendation for Development
Use separate `robots-development.txt` with `Disallow: /` to prevent indexing.

---

## 6. Indexability Assessment

### Private Content Exposure Risk

**To Verify:**
- [ ] `/ctrlup-data/` directory is NOT served via web
- [ ] `server/security/antispam.sqlite` is NOT web-accessible
- [ ] `server/security/rate-limits.sqlite` is NOT web-accessible
- [ ] `.env` files are NOT served
- [ ] `server/` PHP scripts are NOT web-accessible as URLs
- [ ] `.git/` is NOT web-accessible

**Recommended .htaccess rule:**
```apache
<FilesMatch "\.sqlite$">
  Order Allow,Deny
  Deny from all
</FilesMatch>

<Directory "server">
  Order Allow,Deny
  Deny from all
</Directory>
```

---

## 7. Current Implementation Status

### What Exists ✓
- Unique, meaningful titles on all pages
- Unique, appropriate meta descriptions (mostly)
- Canonical URLs on all pages
- Open Graph metadata (title, description, URL, type)
- Favicon (SVG)
- Theme color
- Mobile viewport meta
- Preconnect for Google Fonts
- Accessibility features (skip link, aria-current, aria-expanded)

### What's Missing ✗
- **Sitemap completeness** - 5 pages missing
- **Sitemap metadata** - No lastmod or priority
- **robots.txt rules** - No disallows
- **Open Graph images** - No og:image on any page
- **Twitter Card** - Not implemented
- **Structured data** - No JSON-LD anywhere
- **Analytics** - No GA4 integration yet
- **Dynamic titles** - No React document.title updates per page
- **Alt text** - Limited coverage (only on e-book covers, not tested fully)

---

## 8. Crawlability Summary

| Aspect | Status | Impact |
|--------|--------|--------|
| **JavaScript Rendering** | ⚠️ CSR only | Crawlers see empty pages without JS execution |
| **Metadata** | ✓ Good | Titles and descriptions are good, mostly unique |
| **Sitemap** | ⚠️ Incomplete | 5 pages missing from sitemap |
| **robots.txt** | ⚠️ Too permissive | Should disallow private paths |
| **Canonical URLs** | ✓ Correct | All URLs canonicalised properly |
| **Structured Data** | ✗ None | No schema markup |
| **Open Graph** | ⚠️ Partial | Images missing |
| **Favicon** | ⚠️ SVG only | Should have PNG/ICO fallback |
| **Privacy** | ✓ Likely OK | SQLite files probably not served, verify |
| **Accessibility** | ✓ Good | ARIA attributes, semantic HTML structure present |

---

## Recommendations by Priority

### Phase 1 (Immediate - Blocking)
1. ✓ Create production robots.txt with proper disallow rules
2. ✓ Update sitemap.xml to include all 13 pages
3. Add lastmod and priority to sitemap entries
4. Improve form page titles and descriptions
5. Create social sharing images (1200×630px)
6. Add og:image, og:site_name, twitter:card to all pages

### Phase 2 (High Priority - Before Launch)
1. Implement static pre-rendering or SSR for public pages
2. Add JSON-LD structured data (Organization, WebSite, Service)
3. Add PNG/ICO favicon and apple-touch-icon
4. Verify e-book links and assets
5. Implement Google Analytics 4 integration
6. Test crawlability with Google Search Console tools

### Phase 3 (Medium Priority - Enhancement)
1. Create individual landing pages for Job Board and CV Analyser
2. Create individual landing pages for Career Specialisations
3. Add breadcrumb navigation and schema
4. Implement internal linking strategy
5. Create FAQ schema (if FAQ section added)
6. Create Blog/Article schema for resource hub

### Phase 4 (Low Priority - Optimization)
1. Implement image lazy loading and optimization
2. Optimize Core Web Vitals (LCP, INP, CLS)
3. Add hreflang tags if multi-language support added
4. Create mobile app manifest (if PWA planned)
5. Implement AMP versions (if applicable)

---

## Files to Create/Update

**Phase 1 Deliverables:**
- ✓ `public/robots.txt` (updated)
- ✓ `robots-development.txt` (created)
- ✓ `public/sitemap.xml` (to update)
- ✓ `SEO_AUDIT.md` (this file)
- ✓ `SEO_KEYWORD_MAP.md` (to create)
- `SOCIAL_SHARING_SETUP.md` (to create)
- Configuration variables for `.env` (to add)

**Code Changes:**
- Update HTML page titles and descriptions
- Add Open Graph images
- Add structured data
- Update robots.txt rules
- Create sitemap generation logic

---

## Next Steps

1. **Review this audit** with the team
2. **Prioritize recommendations** by business impact
3. **Allocate resources** for Phases 1-4
4. **Create social images** (design asset needed)
5. **Implement structured data** (content audit needed)
6. **Plan pre-rendering strategy** (architecture decision needed)
7. **Set up Google Search Console** (domain verification required)

---

**Document Status:** Initial Audit Complete  
**Last Updated:** December 8, 2024  
**Next Review:** After Phase 1 implementation  
**Owner:** SEO & Analytics Team
