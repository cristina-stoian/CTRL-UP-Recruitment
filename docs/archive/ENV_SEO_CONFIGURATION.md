# SEO & Analytics Configuration Guide

**Purpose:** Configure SEO, analytics, and marketing settings for CTRL-UP  
**Status:** Phase 1 - Environment Setup  
**Updated:** December 8, 2024

---

## Environment Variables (.env)

Add the following variables to your `.env` file (and `.env.example` for documentation):

```bash
# ============================================================================
# SEO Configuration
# ============================================================================

# Production site URL (used for sitemap, canonical URLs, Open Graph)
SITE_URL=https://ctrl-up.ro

# Enable/disable SEO features in development vs. production
SEO_INDEXING_ENABLED=false
# Set to: false (development) | true (production, after approval)

# Environment detection for robots.txt and meta robots
ENVIRONMENT=development
# Set to: development | staging | production

# ============================================================================
# Google Search Console
# ============================================================================

# Domain verification token (provided by Google)
# Leave empty until you're ready to implement
GOOGLE_SITE_VERIFICATION=

# Reference: See GOOGLE_SEARCH_CONSOLE_SETUP.md for setup steps

# ============================================================================
# Google Analytics 4
# ============================================================================

# GA4 Measurement ID (e.g., G-XXXXXXXXXX)
# Obtain from Google Analytics account
ANALYTICS_ENABLED=false
# Set to: false (development) | true (production, after consent setup)

GA4_MEASUREMENT_ID=
# Leave empty until analytics is approved for use

# Debug mode (logs analytics events to console without sending)
# Use in development to verify event tracking
GA4_DEBUG_MODE=false
# Set to: false (production) | true (local testing)

# Disable features that require additional consent
GOOGLE_SIGNALS_ENABLED=false
# Google Signals uses user data across Google services (optional, usually not recommended)

AD_PERSONALIZATION_ENABLED=false
# Ads personalization without additional consent (usually not recommended)

# ============================================================================
# Social & Open Graph
# ============================================================================

# Official LinkedIn Company Page URL
LINKEDIN_COMPANY_URL=
# Format: https://www.linkedin.com/company/ctrl-up-recruitment/
# Leave empty if not yet created

# Default social sharing image (absolute HTTPS URL)
DEFAULT_OG_IMAGE=/assets/social/ctrlup-og.png
# Recommended: 1200×630px with CtrlUp branding
# This image is used as fallback if page-specific og:image is not set

# ============================================================================
# Content Publishing & Resource Hub
# ============================================================================

# Enable the educational resources hub
RESOURCE_HUB_ENABLED=true

# Prevent publishing of unapproved/draft content to production
PUBLISH_UNAPPROVED_CONTENT=false
# Set to: false (production) | true (staging/development with draft content)

# ============================================================================
# Marketing & Campaign Tracking
# ============================================================================

# Enable UTM and campaign tracking
MARKETING_TRACKING_ENABLED=false
# Set to: false (development) | true (production, after consent setup)

# LinkedIn Insight Tag (optional, only if LinkedIn ads planned)
LINKEDIN_INSIGHT_TAG_ENABLED=false
# This enables LinkedIn user tracking on your site (requires separate consent)

# ============================================================================
# Third-Party Integrations
# ============================================================================

# Cloudflare Turnstile CAPTCHA (optional, for form spam prevention)
TURNSTILE_ENABLED=false
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
# See: https://dash.cloudflare.com/

# ============================================================================
# Development Overrides
# ============================================================================

# Force noindex in development (even if ENVIRONMENT=production)
# Prevents accidental indexing of local/staging sites
FORCE_NOINDEX=true
# Set to: true (development) | false (production)

# Local development analytics debug mode
# Log all analytics events to console without sending to GA4
ANALYTICS_DEBUG_MODE=false
# Set to: false (production) | true (local testing)
```

---

## Configuration Explanation

### SEO Indexing Controls

#### `SITE_URL`
- **Purpose:** Base URL for all SEO metadata (canonicals, sitemaps, etc.)
- **Production:** `https://ctrl-up.ro`
- **Development:** `http://localhost:5173` (or your dev URL)
- **Used in:** Sitemap generation, canonical URLs, Open Graph tags

#### `SEO_INDEXING_ENABLED`
- **Purpose:** Master switch for search engine indexing
- **Development:** `false` (prevents accidental indexing)
- **Production:** `true` (after all SEO setup complete and approved)
- **Used in:** robots.txt generation, noindex meta tags

#### `ENVIRONMENT`
- **Purpose:** Determines which configuration set to use
- **Values:** `development`, `staging`, `production`
- **Used in:** robots.txt rules, analytics settings, noindex behavior

#### `FORCE_NOINDEX`
- **Purpose:** Force `<meta name="robots" content="noindex">` on all pages
- **Development:** `true` (absolute protection against indexing)
- **Production:** `false` (allow indexing per robots.txt)
- **Used in:** HTML head tag generation

---

### Google Search Console Setup

#### `GOOGLE_SITE_VERIFICATION`
- **Purpose:** Domain ownership verification token
- **Source:** Google Search Console
- **Format:** Long alphanumeric string provided by Google
- **Action:** Leave empty during Phase 1, populate after Search Console verification
- **Reference:** See `GOOGLE_SEARCH_CONSOLE_SETUP.md` for step-by-step

---

### Google Analytics 4 Configuration

#### `ANALYTICS_ENABLED`
- **Purpose:** Master switch for GA4 integration
- **Development:** `false` (prevents sending analytics to production GA4 account)
- **Production:** `true` (after consent system is verified)
- **Important:** Must respect existing consent mechanism; do not send analytics before user consent

#### `GA4_MEASUREMENT_ID`
- **Purpose:** GA4 account identifier
- **Format:** `G-XXXXXXXXXX` (11 characters)
- **Source:** Google Analytics admin > Data Streams > Measurement ID
- **Action:** Leave empty until GA4 account is set up and confirmed
- **Reference:** See `GOOGLE_ANALYTICS_SETUP.md` for account creation steps

#### `GA4_DEBUG_MODE`
- **Purpose:** Enable analytics debug mode in browser console
- **Development:** `true` (verify event tracking locally without sending to GA4)
- **Production:** `false` (no debug output in production)
- **Benefit:** Debug mode shows all events that *would* be sent, useful for testing

#### `GOOGLE_SIGNALS_ENABLED`
- **Purpose:** Enable Google Signals (cross-device tracking and demographics)
- **Default:** `false` (not recommended for initial setup)
- **Privacy Consideration:** Requires explicit consent in many jurisdictions
- **Recommendation:** Keep disabled unless specifically approved

#### `AD_PERSONALIZATION_ENABLED`
- **Purpose:** Enable ads personalization in Google Ads
- **Default:** `false` (not recommended for initial setup)
- **Privacy Consideration:** Requires explicit consent in many jurisdictions
- **Recommendation:** Keep disabled unless specifically approved for ads strategy

---

### Social & Open Graph Configuration

#### `LINKEDIN_COMPANY_URL`
- **Purpose:** Official LinkedIn company page link
- **Format:** `https://www.linkedin.com/company/ctrl-up-recruitment/`
- **Action:** 
  1. Verify CtrlUp LinkedIn company page exists
  2. Copy exact URL from browser address bar
  3. Add to .env
- **Used in:** Footer links, social sharing, branding

#### `DEFAULT_OG_IMAGE`
- **Purpose:** Fallback image for social sharing (1200×630px)
- **Path:** Relative to public folder
- **Example:** `/assets/social/ctrlup-og.png`
- **Used in:** `og:image` meta tag on all pages (if page-specific image not set)
- **Design:** Should feature CtrlUp branding, colors (ivory, lavender, sage, orange)

---

### Content Publishing Configuration

#### `RESOURCE_HUB_ENABLED`
- **Purpose:** Show/hide educational resources section
- **Values:** `true` | `false`
- **Use Case:** Disable during development while content is being created

#### `PUBLISH_UNAPPROVED_CONTENT`
- **Purpose:** Prevent draft/unapproved content from appearing in production
- **Development:** `true` (allow drafts to test)
- **Production:** `false` (only published content visible)
- **Important:** Add `status: 'draft'` or `published: false` to unpublished resources

---

### Marketing & Campaign Tracking Configuration

#### `MARKETING_TRACKING_ENABLED`
- **Purpose:** Enable UTM parameter tracking and campaign attribution
- **Development:** `false` (avoid tracking local testing)
- **Production:** `true` (after consent setup confirmed)
- **Used in:** Google Analytics, campaign attribution

#### `LINKEDIN_INSIGHT_TAG_ENABLED`
- **Purpose:** Enable LinkedIn Insight Tag for LinkedIn ads tracking
- **Default:** `false` (not recommended initially)
- **When to Enable:** Only if LinkedIn ads campaign is approved
- **Privacy:** Requires explicit consent or LinkedIn ads opt-in
- **Recommendation:** Plan for Phase 3-4, not Phase 1

---

### Third-Party Integrations

#### `TURNSTILE_ENABLED`
- **Purpose:** Enable Cloudflare Turnstile CAPTCHA on forms
- **Values:** `true` | `false`
- **Use Case:** Spam prevention on contact/hiring forms
- **Recommendation:** Enable in production; disable in development
- **Setup:** See form configuration documentation

---

## Implementation Checklist

### Phase 1: Immediate Setup
- [ ] Copy configuration variables to `.env` file
- [ ] Set `ENVIRONMENT=development`
- [ ] Set `FORCE_NOINDEX=true` (development protection)
- [ ] Set `SEO_INDEXING_ENABLED=false` (development)
- [ ] Set `ANALYTICS_ENABLED=false` (development)
- [ ] Set all API keys and tokens to empty strings initially
- [ ] Verify `.env` is NOT committed to git
- [ ] Update `.env.example` with descriptions (do NOT include real tokens)

### Phase 2: Before Production Launch
- [ ] Create `.env.production` with production values
- [ ] Verify `SITE_URL=https://ctrl-up.ro`
- [ ] Set `ENVIRONMENT=production`
- [ ] Set `FORCE_NOINDEX=false` (allow indexing)
- [ ] Set `SEO_INDEXING_ENABLED=true` (after final approval)
- [ ] Populate `GOOGLE_SITE_VERIFICATION` (after Search Console setup)
- [ ] Populate `GA4_MEASUREMENT_ID` (after GA4 account creation)
- [ ] Set `ANALYTICS_ENABLED=true` (after consent mechanism verified)
- [ ] Populate `LINKEDIN_COMPANY_URL` (after verification)
- [ ] Provide social image at `DEFAULT_OG_IMAGE` path

### Phase 3: Ongoing Operations
- [ ] Monitor `GA4_MEASUREMENT_ID` for data collection
- [ ] Review analytics every week (Phase 1-2), then monthly
- [ ] Update `DEFAULT_OG_IMAGE` path if images relocated
- [ ] Update configuration as new features are added

---

## Development Best Practices

### Local Development (.env)
```bash
SITE_URL=http://localhost:5173
ENVIRONMENT=development
FORCE_NOINDEX=true
SEO_INDEXING_ENABLED=false
ANALYTICS_ENABLED=false
GA4_MEASUREMENT_ID=
GOOGLE_SITE_VERIFICATION=
```

### Staging Environment (.env.staging)
```bash
SITE_URL=https://staging.ctrl-up.ro
ENVIRONMENT=staging
FORCE_NOINDEX=true
SEO_INDEXING_ENABLED=false
ANALYTICS_ENABLED=false
GA4_MEASUREMENT_ID=G-XXXXXXXXXX  # Optional: test with dev GA4 property
```

### Production Environment (.env.production)
```bash
SITE_URL=https://ctrl-up.ro
ENVIRONMENT=production
FORCE_NOINDEX=false
SEO_INDEXING_ENABLED=true
ANALYTICS_ENABLED=true
GA4_MEASUREMENT_ID=G-XXXXXXXXXX  # Production GA4 property
GOOGLE_SITE_VERIFICATION=abc123...  # Production verification token
```

---

## Sensitive Information Guidelines

**Never commit to git:**
- `.env` files (any environment)
- Real `GA4_MEASUREMENT_ID` values
- Real `GOOGLE_SITE_VERIFICATION` tokens
- API keys or secrets

**Always:**
- Keep `.env.example` with blank/example values only
- Use `.gitignore` to exclude `.env*` files
- Document required variables in `.env.example`
- Provide setup instructions for team members

**Hostinger Deployment:**
- Set environment variables in Hostinger control panel / hosting dashboard
- Never paste sensitive values in deployment scripts
- Use Hostinger's environment variable UI if available
- Verify variables are set correctly after deployment

---

## Related Documentation

- `SEO_AUDIT.md` - Current state analysis and issues
- `SEO_KEYWORD_MAP.md` - Keyword strategy and page targeting
- `GOOGLE_SEARCH_CONSOLE_SETUP.md` - Search Console integration steps
- `GOOGLE_ANALYTICS_SETUP.md` - Google Analytics 4 setup guide
- `ROBOTS_CONFIGURATION.md` - robots.txt and indexing control
- `SOCIAL_SHARING_SETUP.md` - Open Graph and social image setup

---

## Questions & Support

For configuration assistance:
1. Review the related documentation files listed above
2. Check `ENVIRONMENT_CONFIGURATION_GUIDE.md` (if exists)
3. Verify `.env.example` contains all required variables
4. Contact the SEO/Analytics team with specific questions

---

**Document Status:** Phase 1 Configuration Guide Complete  
**Last Updated:** December 8, 2024  
**Next Phase:** Implement Google Search Console integration (Phase 2)
