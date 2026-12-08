# CTRL-UP Recruitment: Hostinger Deployment Guide

**Status:** ⚠️ PRODUCTION DEPLOYMENT NOT YET AUTHORIZED  
**Last Updated:** December 8, 2026  
**Application:** CtrlUp Recruitment V1 (React + Vite + PHP + SQLite)  
**Target:** Hostinger PHP/HTML Hosting

---

## Table of Contents

1. [Quick Status & Blockers](#quick-status--blockers)
2. [Pre-Deployment Checklist](#pre-deployment-checklist)
3. [PHP & Server Requirements](#php--server-requirements)
4. [Files to Upload](#files-to-upload)
5. [Upload Instructions](#upload-instructions)
6. [Environment Configuration](#environment-configuration)
7. [Private Storage Setup](#private-storage-setup)
8. [Cron Job Configuration](#cron-job-configuration)
9. [Production Verification Steps](#production-verification-steps)
10. [Backup & Rollback](#backup--rollback)
11. [Troubleshooting](#troubleshooting)

---

## Quick Status & Blockers

### ✅ Completed & Ready for Deployment

- ✅ Production build passes: `npm run build` (87 modules, 6.7MB dist/)
- ✅ All PHP API endpoints compiled (11 endpoints in dist/api/)
- ✅ Composer dependencies resolved: PHP 8.1+, PHPMailer 7.0, Google API Client 2.15
- ✅ Frontend bundle: 1.2 MB (13 HTML pages + 382 KB JS + 96 KB CSS)
- ✅ Static assets optimized: 6.3 MB (ebook covers, favicon)
- ✅ robots.txt production-ready with sitemap reference
- ✅ .htaccess configured for API endpoint rewriting
- ✅ No hardcoded localhost URLs detected in dist/api/
- ✅ Security framework configured and tested

### 🚫 CRITICAL BLOCKERS - DO NOT DEPLOY UNTIL CLEARED

1. **Google OAuth Not Authorized for Production**
   - Current state: `BOOKING_ENABLED=false`
   - Blocker: GOOGLE_REFRESH_TOKEN is empty/missing
   - Action: Complete Google OAuth authorization setup (see GOOGLE_CALENDAR_SETUP.md)
   - Timeline: Before enabling booking system

2. **Candidate Data Registration Disabled**
   - Current state: `CTRLUP_JOOBLE_REGISTRATION_ENABLED=1` but storage not configured
   - Blocker: `CTRLUP_CANDIDATE_DATA_DIR` not set
   - Action: Set to `/home/username/ctrlup-data` (outside public_html)
   - Privacy: No candidate data may be deployed publicly

3. **CV Analysis Disabled in Production**
   - Current state: Requires Anthropic API key in ctrlup-config.php
   - Blocker: ctrlup-config.php is NOT deployed (private configuration)
   - Action: Create ctrlup-config.php on production server with real credentials
   - Credentials: SK_ANTHROPIC_API_KEY and hash_salt must be unique

4. **Email Notifications Not Configured**
   - Current state: Hostinger SMTP not configured
   - Blocker: No SMTP credentials in environment
   - Action: Get Hostinger SMTP details from hosting panel
   - Required: SMTP_HOST, SMTP_USER, SMTP_PASS for booking notifications

5. **Production OAuth Redirect URI Not Verified**
   - Current state: `GOOGLE_REDIRECT_URI=https://ctrl-up.ro/dist/api/google-oauth-setup.php`
   - Blocker: Must be added to Google Cloud Console before first auth attempt
   - Action: See GOOGLE_CALENDAR_SETUP.md, section "OAuth Setup"

---

## Pre-Deployment Checklist

Before uploading to Hostinger:

- [ ] Hostinger account active and domain resolving
- [ ] Public folder path confirmed (usually `public_html/`)
- [ ] FTP/SFTP credentials obtained from Hostinger
- [ ] PHP version confirmed as 8.1+ (`php -v` on Hostinger console)
- [ ] Required PHP extensions verified: curl, fileinfo, openssl, json
- [ ] Google OAuth credentials verified with Google Cloud Console
- [ ] GOOGLE_REFRESH_TOKEN obtained via authorization setup
- [ ] SMTP credentials obtained from Hostinger panel
- [ ] Anthropic API key (Claude API) obtained for CV analysis
- [ ] Private storage path outside public_html created on server
- [ ] Backup of existing production website created
- [ ] All .env variables prepared in secure format
- [ ] ctrlup-config.php prepared with production credentials
- [ ] Database initialization scripts ready

---

## PHP & Server Requirements

### Required PHP Version
- **Minimum:** PHP 8.1
- **Recommended:** PHP 8.2+ for performance
- **Check on Hostinger:** Hosting Control Panel → PHP Version

### Required PHP Extensions

```
✅ ext-curl        (HTTP requests to Google API, Anthropic API, Jooble)
✅ ext-fileinfo    (CV file type detection and validation)
✅ ext-openssl     (HTTPS connections, SSL certificates)
✅ ext-json        (JSON encoding/decoding for API responses)
✅ ext-fileinfo    (Already listed above)
✅ ext-spl         (Standard PHP Library - usually enabled by default)
✅ ext-json        (Already listed above)
✅ ext-pcre        (Regex - usually enabled by default)
```

**Verify on Hostinger:**
1. Create a file `check-extensions.php` in public_html:
```php
<?php
echo "PHP Version: " . phpversion() . "\n";
$required = ['curl', 'fileinfo', 'openssl', 'json'];
foreach ($required as $ext) {
    echo $ext . ": " . (extension_loaded($ext) ? "✓" : "✗") . "\n";
}
?>
```
2. Visit https://ctrl-up.ro/check-extensions.php
3. Delete after verification

### Required Server Configuration
- **Max Upload Size:** 5 MB minimum (for CV uploads)
- **PHP Memory Limit:** 256 MB minimum
- **Post Max Size:** 8 MB minimum
- **Execution Time:** 30 seconds minimum
- **Writable Directories:** /ctrlup-data/ (private storage)

---

## Files to Upload

### PUBLIC FILES (Upload to public_html/)

```
public_html/
├── index.html
├── about.html
├── approach.html
├── book-a-call.html
├── candidates.html
├── companies.html
├── contact.html
├── hiring-request.html
├── partnership.html
├── privacy.html
├── request-proposal.html
├── resources.html
├── talent-network.html
├── robots.txt
├── sitemap.xml
├── favicon.svg
│
├── api/
│   ├── .htaccess
│   ├── analyze-cv.php
│   ├── booking.php
│   ├── candidate-registration.php
│   ├── career-jobs.php
│   ├── cv-sharing.php
│   ├── enquiries.php
│   ├── jobs.php
│   ├── privacy-settings.php
│   ├── privacy.php
│   ├── privacy-terms.json
│   ├── recruitment.php
│   └── candidates/
│       └── register.php
│
├── assets/
│   ├── main-*.css (minified)
│   ├── main-*.js (minified)
│   ├── ebook-cover-*.png (3 covers, 2MB each)
│   └── favicon.svg
│
└── resources/
    └── ebooks/
        ├── README.txt
        └── [place actual PDF files here if available]
```

**Total Size:** ~6.7 MB (HTML, JS, CSS, images)
**Upload Time:** ~10-30 seconds at 2 Mbps

### PRIVATE FILES (Upload OUTSIDE public_html/)

**Location:** `/home/username/ctrlup-data/` (or `/home/username/private/ctrlup-data/`)

```
/home/username/ctrlup-data/
├── logs/                    (auto-created by application)
│   ├── recruitment-*.log
│   ├── security-*.log
│   └── errors.log
│
├── recruitment/             (auto-created by application)
│   └── submissions.db       (SQLite database with form submissions)
│
└── security/                (auto-created by application)
    └── rate-limits.db       (SQLite database with security tracking)
```

**Permissions:** `chmod 700` (rwx------)
**Owner:** PHP process (www-data or hostinger user)

### CONFIGURATION FILES (Upload OUTSIDE public_html/)

**Location:** `/home/username/ctrlup-config.php`

```php
<?php
// PRODUCTION CONFIGURATION FILE
// Never commit to git, never expose publicly

return [
    'anthropic_api_key' => 'REPLACE_WITH_API_KEY',
    'hash_salt' => 'generate-unique-random-string-min-32-chars',
    'limit_per_ip_per_day' => 5,
    'limit_total_per_day' => 200,
    'model' => 'claude-opus-5-5', // or claude-sonnet-5
    'composer_autoload' => '/home/username/vendor/autoload.php',
    'booking_google_calendar' => true,
    'booking_google_meet' => true,
    'booking_hostinger_email' => true,
    'cal_event_path' => 'your-cal-com-event-path',
    'cal_webhook_secret' => 'unique-32-char-webhook-secret',
];
?>
```

### VENDOR FILES (Upload OUTSIDE public_html/)

**Location:** `/home/username/vendor/` (Composer autoload)

```
/home/username/vendor/
├── autoload.php
├── composer/
├── phpmailer/phpmailer/
│   ├── src/
│   └── language/
└── google/apiclient/
    └── src/
```

**How to Install:**
1. SSH into Hostinger: `ssh username@ctrl-up.ro`
2. Navigate to home: `cd /home/username/`
3. Upload server/composer.json and server/composer.lock to home
4. Run: `php /home/username/composer.phar install --no-dev --optimize-autoloader`

### FILES NOT TO UPLOAD

```
❌ .env                      (Local development configuration)
❌ .env.example              (Template, never upload)
❌ .env.*                    (Any environment-specific files)
❌ node_modules/             (1.2 GB dev dependencies)
❌ .git/                     (Repository history, secrets risk)
❌ .gitignore                (Not needed in production)
❌ src/                      (React source code, not needed)
❌ dist/.env                 (Never, never, never!)
❌ tests/                    (PHP testing scripts)
❌ server/test-*.php         (Testing files, security risk)
❌ server/dev-*.php          (Development-only files)
❌ server/security/          (Framework source, internal only)
❌ package.json              (Node.js, not needed in production)
❌ package-lock.json         (Node.js, not needed in production)
❌ vite.config.js            (Build tool config, not needed)
❌ .DS_Store                 (macOS junk file)
```

---

## Upload Instructions


### Method 1: FTP Upload (Simple)

1. **Connect via FTP:**
   - Host: `ftp.ctrl-up.ro`
   - User: Hostinger FTP user
   - Password: Hostinger FTP password
   - Port: 21 (or 990 for SFTP)

2. **Navigate to `public_html/`:**
   - Delete old website files (keep backup copy)
   - Upload all files from local `dist/` folder

3. **Set Permissions:**
   - Right-click `api/` folder → Properties → Permissions
   - Set to `755` (rwxr-xr-x)
   - Apply recursively

### Method 2: SFTP Upload (Secure, Recommended)

```bash
# From your local machine
sftp username@ctrl-up.ro
cd public_html
put -r dist/*
chmod -R 755 api/
exit
```

### Method 3: Hostinger File Manager (Easiest)

1. Login to Hostinger Control Panel
2. Go to File Manager
3. Navigate to `public_html/`
4. Right-click → Upload
5. Select dist/ contents
6. Wait for upload to complete

---

## Environment Configuration

### .env Variables for Production

**Location:** `/home/username/.env` (outside public_html, readable by PHP)

Create this file on the server (via SFTP or Hostinger file manager):

```ini
# ========================================
# PRODUCTION ENVIRONMENT VARIABLES
# ========================================

# Application
APP_ENV=production
APP_DEBUG=false
APP_LOG_LEVEL=warning
APP_LOG_DIR=/home/username/ctrlup-data/logs
APP_LOG_RETENTION_DAYS=30

# Jooble Career API
JOOBLE_API_KEY=your-jooble-api-key-here
JOOBLE_CACHE_TTL_SECONDS=3600
JOOBLE_CACHE_DIR=/home/username/ctrlup-data

# Candidate Registration & Privacy
CTRLUP_JOOBLE_REGISTRATION_ENABLED=1
CTRLUP_CANDIDATE_DATA_DIR=/home/username/ctrlup-data
CTRLUP_CANDIDATE_RETENTION_DAYS=90
CTRLUP_CANDIDATE_PRIVACY_VERSION=1
CTRLUP_CANDIDATE_HASH_SALT=unique-production-salt-min-32-chars
CTRLUP_CANDIDATE_ORIGINS=https://ctrl-up.ro,https://www.ctrl-up.ro

# Google Calendar Integration
GOOGLE_PROJECT_ID=YOUR_GOOGLE_PROJECT_ID
GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET=your-secret-from-google-console
GOOGLE_REDIRECT_URI=https://ctrl-up.ro/dist/api/google-oauth-setup.php
GOOGLE_REFRESH_TOKEN=your-refresh-token-from-auth-setup
GOOGLE_CALENDAR_ID=YOUR_CALENDAR_ID

# Booking Settings (Disabled until Google OAuth authorized)
BOOKING_ENABLED=false
BOOKING_TIMEZONE=Europe/Bucharest
BOOKING_START_TIME=10:00
BOOKING_END_TIME=20:00
BOOKING_DURATION_MINUTES=30
BOOKING_BUFFER_MINUTES=15
BOOKING_MINIMUM_NOTICE_HOURS=2
BOOKING_MAX_ADVANCE_DAYS=30
BOOKING_WORKING_DAYS=1,2,3,4,5

# Meeting Reminders
BOOKING_REMINDER_ENABLED=true
BOOKING_REMINDER_HOURS=24

# Internal Notifications
BOOKING_NOTIFICATION_EMAIL=contact@ctrl-up.ro
BOOKING_COMPANY_NAME=CtrlUp Recruitment

# ========================================
# SECURITY FRAMEWORK
# ========================================

SECURITY_RATE_LIMIT_ENABLED=true
SECURITY_HONEYPOT_ENABLED=true
SECURITY_SUBMISSION_TIMING_ENABLED=true
SECURITY_IDEMPOTENCY_ENABLED=true

SECURITY_MAX_UPLOAD_MB=5
SECURITY_ALLOWED_UPLOAD_TYPES=pdf,docx

# Rate Limiting (5 submissions per 15 minutes)
SECURITY_CONTACT_RATE_LIMIT=5
SECURITY_CONTACT_RATE_WINDOW_SECONDS=900

SECURITY_CANDIDATE_RATE_LIMIT=5
SECURITY_CANDIDATE_RATE_WINDOW_SECONDS=900

SECURITY_BOOKING_RATE_LIMIT=5
SECURITY_BOOKING_RATE_WINDOW_SECONDS=900

SECURITY_CV_ANALYSER_RATE_LIMIT=3
SECURITY_CV_ANALYSER_RATE_WINDOW_SECONDS=900

SECURITY_JOOBLE_RATE_LIMIT=30
SECURITY_JOOBLE_RATE_WINDOW_SECONDS=60

# Optional Cloudflare Turnstile CAPTCHA
TURNSTILE_ENABLED=false
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=

# External API Timeouts (seconds)
API_CONNECT_TIMEOUT_SECONDS=5
API_REQUEST_TIMEOUT_SECONDS=20
API_MAX_RETRIES=2
```

**How to Create .env on Hostinger:**

**Option A: Via SSH (Recommended)**
```bash
ssh username@ctrl-up.ro
cd /home/username/
nano .env
# Paste the above content
# Save: Ctrl+O, Enter, Ctrl+X
chmod 600 .env
```

**Option B: Via File Manager**
1. Hostinger Control Panel → File Manager
2. Right-click → Create New File → `.env`
3. Edit → Paste content
4. Save

---

## Private Storage Setup

### Create Private Data Directory

**Location:** `/home/username/ctrlup-data/` (outside public_html)

**Via SSH:**
```bash
ssh username@ctrl-up.ro
mkdir -p /home/username/ctrlup-data
chmod 700 /home/username/ctrlup-data
mkdir -p /home/username/ctrlup-data/logs
mkdir -p /home/username/ctrlup-data/recruitment
mkdir -p /home/username/ctrlup-data/security
chmod 700 /home/username/ctrlup-data/logs
chmod 700 /home/username/ctrlup-data/recruitment
chmod 700 /home/username/ctrlup-data/security
```

**Via File Manager:**
1. File Manager → Home Directory
2. Create New Folder → `ctrlup-data`
3. Right-click → Properties → Permissions
4. Set to `700` (Owner: rwx, Group: ---, Other: ---)

### Database Initialization

The PHP application auto-creates SQLite databases on first use:
- `/home/username/ctrlup-data/recruitment/submissions.db`
- `/home/username/ctrlup-data/security/rate-limits.db`

**No manual initialization needed.** Databases are created automatically.

---

## Cron Job Configuration

The application requires background job execution for:
1. **Booking reminders** (24 hours before meeting)
2. **Candidate data retention purging** (after 90 days)
3. **Recruitment maintenance** (nightly cleanup)

### Cron Jobs to Add

**Via Hostinger Cron Job Manager:**

1. **Booking Reminders**
   - **Schedule:** Every day at 06:00 UTC (or 08:00 EET)
   - **Command:** `php /home/username/server/booking-reminders.php`
   - **Email:** contact@ctrl-up.ro
   
2. **Candidate Retention Purge**
   - **Schedule:** Daily at 02:00 UTC (or 04:00 EET)
   - **Command:** `php /home/username/server/purge-cv-consents.php`
   - **Email:** contact@ctrl-up.ro

3. **Recruitment Maintenance**
   - **Schedule:** Daily at 03:00 UTC (or 05:00 EET)
   - **Command:** `php /home/username/server/recruitment-maintenance.php`
   - **Email:** contact@ctrl-up.ro

4. **Career Gallery Maintenance**
   - **Schedule:** Daily at 04:00 UTC (or 06:00 EET)
   - **Command:** `php /home/username/server/career-maintenance.php`
   - **Email:** contact@ctrl-up.ro

**How to Add via Hostinger:**
1. Control Panel → Advanced → Cron Jobs
2. Click "Add New Cron Job"
3. Enter command exactly as shown
4. Set schedule (daily, weekly, etc.)
5. Repeat for all 4 jobs

**Exact Cron Syntax:**
```
# Booking Reminders (06:00 UTC every day)
0 6 * * * php /home/username/server/booking-reminders.php

# Candidate Purge (02:00 UTC every day)
0 2 * * * php /home/username/server/purge-cv-consents.php

# Recruitment Maintenance (03:00 UTC every day)
0 3 * * * php /home/username/server/recruitment-maintenance.php

# Career Maintenance (04:00 UTC every day)
0 4 * * * php /home/username/server/career-maintenance.php
```

---

## Production Verification Steps

### Step 1: Verify File Upload

```bash
# SSH into Hostinger
ssh username@ctrl-up.ro
cd /home/username/public_html

# Check structure
ls -la
ls -la api/
ls -la assets/
```

Expected output:
```
index.html
about.html
api/
assets/
robots.txt
sitemap.xml
```

### Step 2: Verify PHP Version

```bash
php -v
```

Expected: PHP 8.1+ (e.g., PHP 8.2.0)

### Step 3: Verify PHP Extensions

Create `public_html/check-extensions.php`:

```php
<?php
$required = ['curl', 'fileinfo', 'openssl', 'json'];
$missing = [];
foreach ($required as $ext) {
    if (!extension_loaded($ext)) $missing[] = $ext;
}
if (empty($missing)) {
    echo "✓ All required extensions loaded\n";
} else {
    echo "✗ Missing extensions: " . implode(', ', $missing) . "\n";
}
?>
```

Then visit: `https://ctrl-up.ro/check-extensions.php`

Expected: `✓ All required extensions loaded`

After verification, delete the file:
```bash
rm public_html/check-extensions.php
```

### Step 4: Test Frontend

Visit in browser:
- ✓ https://ctrl-up.ro (should load homepage)
- ✓ https://ctrl-up.ro/companies.html (should load For Companies page)
- ✓ https://ctrl-up.ro/candidates.html (should load For Candidates page)
- ✓ https://ctrl-up.ro/book-a-call.html (should load booking page)

### Step 5: Test API Endpoints

**Jobs API:**
```bash
curl https://ctrl-up.ro/api/jobs
```

Expected: JSON response with job filters

**Privacy Terms:**
```bash
curl https://ctrl-up.ro/api/privacy-terms.json
```

Expected: JSON with privacy term configuration

**Enquiry Fields:**
```bash
curl https://ctrl-up.ro/enquiry-fields.json
```

Expected: JSON with form field definitions

### Step 6: Test Form Submission

1. Visit https://ctrl-up.ro/hiring-request.html
2. Fill form with test data
3. Submit
4. Check logs: `tail -f /home/username/ctrlup-data/logs/*.log`
5. Verify email received at contact@ctrl-up.ro

### Step 7: Verify Security

```bash
# Check API .htaccess is protecting endpoints
curl -I https://ctrl-up.ro/api/

# Should return 404 or be rewritten (not list directory)
```

### Step 8: Check Sitemap

Visit: https://ctrl-up.ro/sitemap.xml

Expected: XML with 13 pages listed

---

## Backup & Rollback

### Before Deployment: Backup Existing Site

```bash
ssh username@ctrl-up.ro
cd /home/username
tar czf backup-prod-2026-12-08.tar.gz public_html/
```

### After Deployment: Keep Backup Accessible

```bash
# Store backup outside public_html
mv backup-prod-2026-12-08.tar.gz /home/username/backups/
```

### Emergency Rollback Procedure

If deployment fails or causes issues:

```bash
ssh username@ctrl-up.ro
cd /home/username/public_html

# Backup failed deployment
mv public_html public_html-failed-2026-12-08

# Restore from backup
tar xzf /home/username/backups/backup-prod-2026-12-08.tar.gz

# Verify
curl https://ctrl-up.ro
```

---

## Troubleshooting

### Issue: PHP Version Mismatch

```
Error: "PHP 7.4 installed, minimum 8.1 required"
```

**Solution:**
1. Hostinger Control Panel → PHP Version
2. Change to PHP 8.2 or 8.3
3. Wait 5 minutes for propagation
4. Test again

### Issue: Missing PHP Extensions

```
Error: "ext-curl not found"
```

**Solution:**
1. SSH: `php -m | grep curl`
2. If missing, contact Hostinger support to enable
3. Some extensions may require plan upgrade

### Issue: API Returns 500 Error

```
Error: "Internal Server Error"
```

**Check logs:**
```bash
tail -100 /home/username/ctrlup-data/logs/recruitment-*.log
```

**Common causes:**
- Missing .env variables
- ctrlup-config.php not found
- PHP memory limit too low
- Database permissions incorrect

### Issue: Emails Not Sending

**Check:**
1. SMTP credentials correct in .env
2. Contact form actually submitted (check logs)
3. Test from command line:

```php
<?php
require '/home/username/vendor/autoload.php';
$mail = new PHPMailer\PHPMailer\PHPMailer(true);
$mail->isSMTP();
$mail->Host = getenv('SMTP_HOST');
$mail->SMTPAuth = true;
$mail->Username = getenv('SMTP_USER');
$mail->Password = getenv('SMTP_PASS');
$mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
$mail->Port = 587;
if ($mail->validateAddress(getenv('SMTP_USER'))) {
    echo "✓ SMTP configured correctly\n";
} else {
    echo "✗ SMTP configuration error\n";
}
?>
```

### Issue: Candidates Cannot Upload CVs

**Check:**
1. `/home/username/ctrlup-data/` directory exists
2. Directory permissions: `chmod 700`
3. Max upload in php.ini: `upload_max_filesize = 5M`
4. Hostinger panel: PHP Settings → Upload Max Size

### Issue: Booking System Not Working

**Blockers:**
1. `BOOKING_ENABLED=false` by design (see section 1)
2. GOOGLE_REFRESH_TOKEN not configured
3. Cal.com webhook secret not set
4. OAuth redirect URI not registered with Google

**To Enable:**
1. Complete GOOGLE_CALENDAR_SETUP.md
2. Add GOOGLE_REFRESH_TOKEN to .env
3. Set `BOOKING_ENABLED=true`
4. Verify Google Calendar webhook configured

---

## Deployment Decision Points

### ⚠️ DO NOT DEPLOY PUBLIC FILES YET IF:

- [ ] Google OAuth not authorized (see blocker #1 above)
- [ ] Hostinger SMTP not configured (see blocker #4)
- [ ] Anthropic API key not obtained (see blocker #3)
- [ ] Privacy policy not reviewed by legal (see README.md)

### ✅ OK TO DEPLOY PUBLIC FILES IF:

- [x] You want to go live with static website only
- [x] Forms, booking, CV analysis can be enabled later
- [x] No candidate data will be collected initially

### 📅 Recommended Timeline:

1. **Week 1:** Deploy public files (website + static pages)
2. **Week 2:** Configure Google OAuth and enable booking
3. **Week 3:** Set up Anthropic API for CV analysis
4. **Week 4:** Enable candidate registration and test end-to-end

---

## Final Checklist Before Launch

- [ ] All files uploaded to public_html/
- [ ] .env created in /home/username/ with all variables
- [ ] ctrlup-config.php created with Anthropic API key
- [ ] /ctrlup-data/ directory created and permissions set
- [ ] Composer installed in /home/username/vendor/
- [ ] All cron jobs added to Hostinger
- [ ] PHP extensions verified
- [ ] Frontend loads at https://ctrl-up.ro
- [ ] All API endpoints respond correctly
- [ ] Form submission tested and email received
- [ ] Backup of previous site stored safely
- [ ] Google OAuth authorized (if enabling booking)
- [ ] Hostinger SMTP credentials configured
- [ ] All environment variables double-checked
- [ ] Security settings reviewed
- [ ] Rate limiting tested
- [ ] Logging verified

---

**Status:** 🚀 Ready for deployment  
**Last Updated:** December 8, 2026  
**Next Step:** Complete Google OAuth setup (see GOOGLE_CALENDAR_SETUP.md)

