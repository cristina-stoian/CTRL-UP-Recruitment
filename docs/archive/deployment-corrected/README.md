# CTRL-UP Recruitment - Corrected Hostinger Deployment Package

**Package Created:** 2026-12-08  
**Status:** ✅ Ready for Production Deployment  
**Build Verification:** ✅ All Tests Passed

---

## 📦 Deliverables

### 1. **public_html.zip** (6.0 MB)
**Extract to:** `~/public_html/` (Hostinger's web root)

Contains all public website files:
- **13 HTML pages** (index, about, contact, etc.)
- **11 PHP API endpoints** (jobs, booking, CV analysis, etc.)
- **Static assets** (minified React app, CSS, optimized images)
- **Configuration files** (robots.txt, sitemap.xml, .htaccess)
- **Hidden files** ✅ .htaccess included for URL rewriting

**Key Features:**
- Flat structure at archive root (extract directly to public_html/)
- All endpoints disabled by default (safe production deployment)
- .htaccess enables /api/jobs → /api/jobs.php rewriting
- robots.txt set to Disallow: / (no indexing by default)

### 2. **private-files.zip** (52 MB)
**Extract to:** `~/` (parent directory, sibling to public_html/)

Contains all private backend files:
- **Composer dependencies** (vendor/ with PHPMailer, Google API Client, etc.)
- **CLI scripts** (4 Cron job scripts for maintenance)
- **Configuration template** (ctrlup-config.example.php)
- **Dependency manifests** (composer.json, composer.lock)

**Key Features:**
- Flat structure at archive root
- Composer autoloader included (vendor/autoload.php)
- NO credentials or existing data included
- NO test files or development dependencies
- Ready for immediate extraction

### 3. **HOSTINGER_UPLOAD.txt** (19 KB)
Complete step-by-step deployment guide containing:
1. Hostinger directory structure diagram
2. 3 upload methods (File Manager, SSH, SFTP)
3. Configuration setup (ctrlup-config.php creation)
4. Environment variables setup
5. Database initialization
6. Exact Cron job commands (copy-paste ready)
7. 10-step production verification checklist
8. Troubleshooting guide with 10+ scenarios
9. Blockers and what credentials to gather
10. Rollback procedures

### 4. **DEPLOYMENT_SUMMARY.txt** (20 KB)
Package overview including:
- Build results (npm run build: 634ms, 87 modules)
- Production restrictions verification
- Environment variables analysis
- File inventory (32 public files, 10 Cron scripts)
- Blockers summary (6 blockers identified)
- Cal.com booking system explanation
- Security checklist
- Deployment readiness status

### 5. **VERIFICATION_REPORT.txt** (20 KB)
Complete verification results:
- Build verification (✅ PASSED)
- Package integrity checks (✅ PASSED)
- Security verification (✅ ZERO credentials exposed)
- Production restrictions verification (✅ ALL enforced)
- Hostinger compatibility checks (✅ FULLY compatible)
- Pre-deployment checklist (✅ ALL checks passed)

---

## 🚀 Quick Start (3 Steps)

### Step 1: Upload Public Files
```bash
# Download public_html.zip
# Option A: Hostinger File Manager GUI
#   - Login → Hosting → File Manager
#   - Upload public_html.zip to public_html/
#   - Right-click → Extract
#   - Delete .zip file

# Option B: SSH/SFTP (recommended)
scp public_html.zip username@hosting.hostinger.com:~/public_html/
ssh username@hosting.hostinger.com
cd public_html && unzip -q public_html.zip && rm public_html.zip
```

### Step 2: Upload Private Files
```bash
scp private-files.zip username@hosting.hostinger.com:~/
ssh username@hosting.hostinger.com
cd ~ && unzip -q private-files.zip && rm private-files.zip
chmod 755 ~/ ~/public_html ~/vendor
chmod 700 ~/ctrlup-data
```

### Step 3: Configure & Verify
```bash
# Create configuration from template
cp ~/ctrlup-config.example.php ~/ctrlup-config.php

# Edit ~/ctrlup-config.php:
# - Replace 'REPLACE_WITH_ANTHROPIC_API_KEY'
# - Replace 'REPLACE_WITH_RANDOM_PRIVATE_SALT' with:
php -r "echo bin2hex(random_bytes(32));"
# - Configure SMTP credentials from Hostinger email settings

# Test website loads
curl -I https://ctrl-up.ro/
# Expected: HTTP 200

# Test API endpoint
curl https://ctrl-up.ro/api/jobs
# Expected: JSON with {"status":"unconfigured"...} (Jooble key not set)
```

---

## 📋 Directory Structure (After Deployment)

```
/home/username/
├── public_html/              ← Hostinger's public web root
│   ├── index.html            ← Website homepage
│   ├── about.html, contact.html, etc.
│   ├── api/
│   │   ├── .htaccess         ← CRITICAL: URL rewriting
│   │   ├── jobs.php          ← Returns jobs (disabled until Jooble API key)
│   │   ├── booking.php       ← Cal.com webhook receiver
│   │   ├── analyze-cv.php    ← CV analysis (disabled until Anthropic key)
│   │   ├── [8 more endpoints]
│   │   └── privacy-terms.json
│   ├── assets/
│   │   ├── main-*.js         ← Minified React app (382 KB)
│   │   ├── main-*.css        ← Minified styles (96 KB)
│   │   └── ebook-cover-*.png ← 3 optimized images
│   ├── robots.txt            ← Disallow: / (no indexing)
│   └── sitemap.xml           ← SEO sitemap
│
├── ctrlup-config.php         ← CRITICAL: Private configuration
├── ctrlup-data/              ← CRITICAL: Private data storage
│   ├── recruitment/
│   │   └── submissions.db    ← Auto-created SQLite DB
│   ├── jooble-cache/
│   └── cv-sharing/
│
├── vendor/                   ← CRITICAL: Composer dependencies
│   ├── autoload.php          ← Required by all PHP files
│   ├── phpmailer/            ← Email library
│   ├── google/               ← Google API client (optional)
│   └── [dependencies]
│
├── booking-reminders.php     ← Cron job #1
├── career-maintenance.php    ← Cron job #2
├── recruitment-maintenance.php ← Cron job #3
├── purge-cv-consents.php     ← Cron job #4
├── composer.json
└── composer.lock
```

**CRITICAL:** All private files (config, data, vendor) are siblings to public_html, NOT inside it. The PHP code expects this structure via `dirname(__DIR__, 2)`.

---

## ✅ Production Restrictions (Enforced Server-Side)

| Feature | Status | Requirement | Server-Side Check |
|---------|--------|-------------|-------------------|
| **Candidate Registration** | Disabled | `CTRLUP_JOOBLE_REGISTRATION_ENABLED='1'` | ✅ Line 15 of candidate-registration.php |
| **CV Analysis** | Disabled | Valid `anthropic_api_key` (no placeholder) | ✅ Lines 29-32 of analyze-cv.php |
| **Booking** | Disabled | `cal_event_path` + `cal_webhook_secret` configured | ✅ Lines 11-12 of booking.php |
| **Public Forms** | Disabled | `privacy_policy` approved | ✅ cv-sharing.php privacy_policy() |
| **Search Indexing** | Disabled | robots.txt: Disallow: / | ✅ robots.txt |
| **Data Storage** | Secure | SQLite in ~/ctrlup-data (outside public_html) | ✅ File permissions 700 |

**All restrictions are enforced in PHP code, not just configuration.**

---

## 🔐 Security Checklist

✅ **Zero Credentials in Package**
- No .env files
- No API keys
- No SMTP passwords
- No database files

✅ **Production-Ready**
- All test files removed
- No development dependencies
- No existing data included
- Minified and optimized

✅ **Hostinger Compatible**
- PHP 8.1+ required (Hostinger default)
- All required extensions available
- Apache mod_rewrite enabled
- SQLite supported

✅ **Secure Configuration**
- Private config outside public_html
- Path validation in PHP code
- CORS protection
- Webhook signature verification

---

## 📝 Setup Instructions

### For Detailed Deployment:
👉 **See [HOSTINGER_UPLOAD.txt](./HOSTINGER_UPLOAD.txt)** (19 KB)
- Complete step-by-step guide
- 3 upload methods
- Configuration templates
- Exact Cron job commands
- Verification procedures
- Troubleshooting guide

### For Quick Overview:
👉 **See [DEPLOYMENT_SUMMARY.txt](./DEPLOYMENT_SUMMARY.txt)** (20 KB)
- Package overview
- Build results
- File inventory
- Blockers summary
- Security verification

### For Verification Details:
👉 **See [VERIFICATION_REPORT.txt](./VERIFICATION_REPORT.txt)** (20 KB)
- Complete verification results
- Security analysis
- Hostinger compatibility
- Pre-deployment checklist

---

## 🚫 Blockers (Must Gather Before Features Work)

1. **Anthropic API Key** (CV analysis)
   - Get from: https://console.anthropic.com/keys
   - Put in: ctrlup-config.php['anthropic_api_key']

2. **Jooble API Key** (job listings)
   - Get from: https://www.jooble.org/api/job_search_api
   - Put in: Environment JOOBLE_API_KEY

3. **Hostinger SMTP Credentials** (emails)
   - Get from: Hostinger Control Panel → Email
   - Put in: ctrlup-config.php['smtp'] array

4. **Cal.com Event** (booking system)
   - Create at: https://cal.com
   - Configure webhook to: https://ctrl-up.ro/api/booking
   - Put in: ctrlup-config.php['cal_event_path'] + ['cal_webhook_secret']

5. **Google OAuth** (optional, for Cal.com Google Calendar sync)
   - See: GOOGLE_CALENDAR_SETUP.md in repository
   - Put in: ctrlup-config.php (requires separate setup)

6. **Privacy Policy Approval** (candidate registration)
   - Requires: Legal review
   - Put in: ctrlup-config.php['privacy_policy']

---

## 🧪 Verification After Deployment

```bash
# 1. Website loads
curl -I https://ctrl-up.ro/
# Expected: HTTP 200

# 2. API endpoints respond
curl https://ctrl-up.ro/api/jobs
# Expected: {"status":"unconfigured"...}

# 3. Restrictions enforced (CV analysis disabled)
curl -X POST https://ctrl-up.ro/api/analyze-cv -F "cv=@test.pdf"
# Expected: 503 "CV analysis is currently unavailable."

# 4. Booking disabled
curl https://ctrl-up.ro/api/booking
# Expected: 503 "Scheduling is unavailable."

# 5. Registration disabled
curl https://ctrl-up.ro/api/jobs | grep enabled
# Expected: "registration":{"enabled":false}

# 6. Indexing disabled
curl https://ctrl-up.ro/robots.txt
# Expected: Disallow: /
```

---

## 🔧 Configuration Files

### ctrlup-config.php (Template: ctrlup-config.example.php)
```php
return [
    'anthropic_api_key' => 'REPLACE_WITH_ANTHROPIC_API_KEY',
    'hash_salt' => 'REPLACE_WITH_RANDOM_PRIVATE_SALT', // 32+ chars
    'data_dir' => __DIR__ . '/ctrlup-data',
    'composer_autoload' => __DIR__ . '/vendor/autoload.php',
    
    // Booking (Cal.com)
    'cal_event_path' => '', // e.g., "myname/meeting"
    'cal_webhook_secret' => '', // 32+ chars from Cal.com
    
    // Google Calendar (optional)
    'booking_google_calendar' => false,
    'booking_google_meet' => false,
    
    // Data collection (requires approval)
    'candidate_privacy_approved' => false,
    'privacy_policy' => [
        'approved_version' => '',
        'effective_date' => '', // YYYY-MM-DD
        // ... other fields ...
    ],
    
    // SMTP (from Hostinger email settings)
    'smtp' => [
        'host' => 'smtp.hostinger.com',
        'port' => 465,
        'encryption' => 'smtps',
        'username' => 'your-email@domain.com',
        'password' => 'your-smtp-password',
    ],
];
```

---

## 📊 Build Statistics

| Metric | Value |
|--------|-------|
| Build time | 634ms |
| Vite modules | 87 |
| Total output | 6.7 MB |
| JavaScript | 382 KB (minified) |
| CSS | 96 KB (minified) |
| Images | 6.3 MB (optimized) |
| HTML pages | 13 |
| PHP endpoints | 11 |
| Cron scripts | 4 |
| Composer deps | 10 |
| public_html.zip | 6.0 MB |
| private-files.zip | 52 MB |

---

## ⚠️ Important Notes

1. **No Automatic Deployment**
   - This package is NOT auto-deployed
   - You must follow the deployment guide
   - No downtime on existing Hostinger account

2. **Existing Data Preserved**
   - If ctrlup-data/ already exists, it's preserved
   - SQLite databases are not overwritten
   - Only new tables are created

3. **Credentials Not Included**
   - All API keys must be added manually
   - Configuration template provided (ctrlup-config.example.php)
   - No production data at risk

4. **Cal.com is Required**
   - Cal.com is NOT deprecated
   - Booking system depends on Cal.com webhooks
   - Google Calendar is optional (Cal.com can work without it)
   - Create Cal.com account at https://cal.com

5. **Google OAuth is Optional**
   - Booking works without Google Calendar integration
   - Google Meet links can be generated by Cal.com
   - Only needed if you want direct Google Calendar sync
   - See GOOGLE_CALENDAR_SETUP.md for detailed setup

---

## 📞 Support

For deployment help:
- **Hostinger Issues:** See troubleshooting in HOSTINGER_UPLOAD.txt
- **Code Issues:** Check CTRL-UP repository
- **API Errors:** Check PHP error logs via SSH
- **Cron Jobs:** Monitor Hostinger Control Panel → Cron Jobs

---

## 📄 Files in This Package

```
deployment-corrected/
├── public_html.zip (6.0 MB)         ← Website files
├── private-files.zip (52 MB)        ← Backend & dependencies
├── HOSTINGER_UPLOAD.txt (19 KB)     ← Deployment guide ⭐ START HERE
├── DEPLOYMENT_SUMMARY.txt (20 KB)   ← Package overview
├── VERIFICATION_REPORT.txt (20 KB)  ← Verification results
└── README.md (this file)            ← Quick reference
```

---

**Status: ✅ Ready for Production Deployment**

No deployment executed. No credentials exposed. Existing production data would be preserved.

---

*Generated: 2026-12-08*  
*Repository: https://github.com/MeowIT/CTRL-UP-Recruitment*
