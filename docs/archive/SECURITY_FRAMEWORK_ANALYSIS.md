# CTRL-UP Security Framework Implementation - Analysis & Plan

**Date:** 2026-12-08  
**Status:** In Progress  
**Agent:** Security Implementation Task (2915aae5-9e7f-46cc-a341-5f1b55a0571e)

---

## 1. Project Scope Summary

Implement a centralised server-side validation, anti-spam protection, and error handling framework across the CtrlUp website.

**Scope includes:**
- 13 forms and public API endpoints identified
- File upload security for CVs and job descriptions
- Layered anti-spam controls (honeypot, submission timing, rate limiting)
- Centralised error handling and logging
- Optional Cloudflare Turnstile CAPTCHA support
- Duplicate submission prevention
- External API failure management (Google Calendar, Jooble, Anthropic)

**Scope excludes:**
- Redesigning the website or changing visual identity
- Introducing separate backend or CRM
- Activating production bookings without approval
- Storing real candidate data if currently disabled
- Modifying unrelated functionality

---

## 2. Forms and Endpoints Inventory

### Contact & Inquiry Forms

| ID | Form Name | Endpoint | Method | Fields | File Upload |
|---|---|---|---|---|---|
| form-001 | General Contact - Company | /api/enquiries.php | POST | type, name, company, email, role, message | No |
| form-002 | General Contact - Candidate | /api/enquiries.php | POST | type, name, email, message | No |
| form-003 | Join Talent Network | /api/enquiries.php | POST | Multi-step (contact, role, desiredPosition, etc) | Yes (CV) |
| form-004 | Hiring Request | /api/enquiries.php | POST | jobTitle, description, budget, deadline, etc | Yes (Job Description) |
| form-005 | Request Proposal | /api/enquiries.php | POST | name, email, company, details | No |
| form-006 | Become Partner | /api/enquiries.php | POST | name, email, company, interestArea, message | No |

### Booking Forms

| ID | Form Name | Endpoint | Method | Fields | File Upload |
|---|---|---|---|---|---|
| form-007 | Book a Call | /api/booking-manager.php | POST | email, name, date, time | No |
| form-008 | Cancel Booking | /api/booking-manager.php | POST | bookingId, managementToken | No |
| form-009 | Reschedule Booking | /api/booking-manager.php | POST | bookingId, newDate, newTime, managementToken | No |

### Analysis & Candidate Forms

| ID | Form Name | Endpoint | Method | Fields | File Upload |
|---|---|---|---|---|---|
| form-010 | CV Analyser | /api/analyze-cv.php | POST | cv_file, consent, privacyVersion, shareCV | Yes (PDF) |
| form-011 | Candidate Registration | /api/candidates/register.php | POST | email, phone, linkedin, yearsOfExperience, resume | Yes (CV) |

### API Endpoints

| ID | Form Name | Endpoint | Method | Fields | File Upload |
|---|---|---|---|---|---|
| form-012 | Jooble Job Search | /api/career-jobs.php | GET | query, location, page, sort | No |
| form-013 | Newsletter (if implemented) | /api/newsletter.php | POST | email | No |

---

## 3. Security Implementation Plan

### Phase 1: Foundation (In Progress)

**Task:** Create centralised security framework modules  
**Status:** Agent working on this  
**Deliverables:**

1. **dist/api/security-config.php** - Configuration loader
   - Load security settings from .env
   - Provide defaults for all security variables
   - Validate required settings
   
2. **dist/api/security-validation.php** - Validation framework
   - Email validation (FILTER_VALIDATE_EMAIL + additional checks)
   - Phone validation (international format, 10+ digits, +prefix)
   - Text validation (UTF-8, min/max length, Romanian diacritics)
   - Numeric validation (integer/decimal, ranges)
   - Date/time validation (ISO format, reasonable bounds)
   - Dropdown/select validation (against allowed values)
   - URL validation (http/https, valid schemes)
   - Consent validation
   - File MIME type checking (PHP Fileinfo)
   - File signature validation (PDF, DOCX magic bytes)
   
3. **dist/api/security-rate-limit.php** - Rate limiting
   - Persistent SQLite storage (ctrlup-data/security/rate-limits.sqlite)
   - Per-endpoint rate limiting
   - Per-IP rate limiting (privacy-preserving)
   - Per-email rate limiting (where appropriate)
   - Configurable limits and time windows
   - Automatic expired record cleanup
   - Retry-After header support
   
4. **dist/api/security-antispam.php** - Anti-spam controls
   - Honeypot field validation
   - Server-issued form tokens (10-minute expiration)
   - Submission timing validation
   - Token reuse prevention
   
5. **dist/api/security-file-upload.php** - File upload security
   - Server-side MIME type detection (not browser headers)
   - File signature validation (PDF, DOCX)
   - Max file size enforcement (5 MB default)
   - Random filename generation
   - Path traversal protection
   - Dangerous file rejection (.php, .exe, .js, etc)
   - Archive bomb prevention
   - Secure temporary file cleanup
   
6. **dist/api/security-error-handling.php** - Consistent error responses
   - JSON response structure for all responses
   - Proper HTTP status codes
   - User-friendly error messages (English)
   - Request ID generation
   - Never expose: stack traces, file paths, SQL, credentials, PII
   - Production error sanitisation
   
7. **dist/api/security-logging.php** - Structured logging
   - Timestamp, request ID, endpoint, operation, error category
   - Sanitised diagnostic information
   - Never log: passwords, tokens, API keys, PII
   - Configurable log retention (30 days default)
   - Automatic log rotation
   - Store logs outside public directory
   
8. **dist/api/security.php** - Master loader
   - Single require to include all security modules

### Phase 2: Endpoint Integration (Planned)

**Task:** Integrate security framework into all endpoints

Each endpoint will:
1. Use centralised configuration loader
2. Implement server-side validation using security-validation.php
3. Apply rate limiting checks
4. Use error handling framework
5. Log all operations with sanitisation
6. Handle external API failures gracefully

**Endpoints to update:**
- `/api/enquiries.php` - Contact & inquiry forms
- `/api/booking-manager.php` - Booking operations
- `/api/analyze-cv.php` - CV Analysis
- `/api/candidates/register.php` - Candidate registration
- `/api/career-jobs.php` - Jooble integration
- `/api/google-calendar.php` - Calendar operations

### Phase 3: Frontend Integration (Planned)

**Task:** Add anti-spam controls and validation UI to forms

**Components to update:**
- RecruitmentForms.jsx - Add honeypot field, form tokens, loading states
- BookingPage - Add submission protection
- CV Analyser form - Add honeypot, tokens
- Candidate Registration - Add honeypot, tokens

### Phase 4: Testing (Planned)

**Task:** Create comprehensive test suite

**Test coverage:**
- Validation: email, phone, text, URLs, dates, dropdowns
- File uploads: MIME types, signatures, oversized files
- Rate limiting: enforce limits, verify headers
- Honeypot: detect bot submissions
- Duplicate prevention: idempotency keys
- Error messages: consistency, no exposure of secrets
- Logging: verify sanitisation
- External APIs: timeout handling, retries
- Mobile/desktop responsiveness
- Keyboard navigation & screen reader compatibility

### Phase 5: Documentation (Planned)

**Task:** Create SECURITY_IMPLEMENTATION.md

---

## 4. Existing Architecture Analysis

### Current Technology Stack
- **Frontend:** Vite + React (components in src/components/)
- **Backend:** PHP 7.4+ with prepared statements
- **Database:** SQLite (recruitment, talent network, CVs)
- **Hosting:** Hostinger
- **Email:** PHPMailer with Hostinger SMTP
- **APIs:** Google Calendar, Google OAuth, Jooble, Anthropic Claude
- **File Storage:** Outside public directory (ctrlup-data/)

### Current Security Implementations

**Already implemented:**
- File size limit checks (5 MB)
- PDF/DOCX validation
- Email validation (filter_var)
- Phone validation (regex pattern)
- Whitespace normalisation
- UTF-8 encoding checks
- CORS checks for local development
- Private configuration loading (.env pattern)
- Database error handling with rollback
- PRAGMA secure_delete for sensitive data
- Null byte rejection
- SQL prepared statements throughout

**Missing or incomplete:**
- Rate limiting (only daily quota per form)
- Honeypot fields
- Submission timing checks
- Duplicate submission prevention
- Centralised error handling (some inconsistency)
- Structured logging
- CSRF tokens (not explicitly mentioned)
- Cloudflare Turnstile integration
- API timeout configuration
- Request payload size checks
- Unexpected field rejection

### Existing Configuration Pattern

```php
// From cv-sharing.php
function cv_config(): ?array {
    $value = getenv('CTRLUP_CANDIDATE_HASH_SALT');
    // Load from environment variables
    // Validate required settings
    // Return configuration array
}
```

**New security configuration will follow same pattern:**
- Load from .env using getenv()
- Include .env.example with comments
- Validate required security settings
- Provide sensible defaults
- Never expose to Vite frontend

### Database Patterns

SQLite databases stored in ctrlup-data/:
- `recruitment/enquiries.sqlite` - Contact & inquiry forms
- `recruitment/talent.sqlite` - Talent Network candidates
- `cv-sharing/` - Shared CV storage
- **New:** `security/rate-limits.sqlite` - Rate limiting records
- **New:** `security/form-tokens.sqlite` - Anti-spam tokens & honeypot

---

## 5. Security Vulnerabilities Identified

### High Priority

1. **No rate limiting on booking creation** - Could enable DoS attacks
2. **No honeypot or submission timing** - Vulnerable to bot spam
3. **No duplicate submission prevention** - Could create duplicate bookings/notifications
4. **No CSRF protection for POST operations** - State-changing operations vulnerable
5. **No form idempotency keys** - Retried requests could cause duplicates

### Medium Priority

6. **Missing Turnstile CAPTCHA support** - No advanced bot protection
7. **Inconsistent error handling** - Leaks technical details in some responses
8. **No structured logging** - Hard to audit security events
9. **API timeout configuration not exposed** - External API failures could hang
10. **No export control for file access** - CVs accessible without proper auth check

### Low Priority

11. **Limited international character support in some validators**
12. **Browser-provided MIME types trusted in some cases**
13. **No explicit request size limits** - Relies on PHP defaults

---

## 6. Configuration Variables

### .env Extensions Required

```env
# Application Environment
APP_ENV=development
APP_DEBUG=false

# Security Enablement
SECURITY_RATE_LIMIT_ENABLED=true
SECURITY_HONEYPOT_ENABLED=true
SECURITY_SUBMISSION_TIMING_ENABLED=true
SECURITY_IDEMPOTENCY_ENABLED=true

# File Upload Security
SECURITY_MAX_UPLOAD_MB=5
SECURITY_ALLOWED_UPLOAD_TYPES=pdf,docx

# Rate Limiting Per Endpoint (5 per 15 minutes default)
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

# Optional Cloudflare Turnstile
TURNSTILE_ENABLED=false
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=

# Logging
APP_LOG_LEVEL=warning
APP_LOG_DIR=
APP_LOG_RETENTION_DAYS=30

# External API Timeouts
API_CONNECT_TIMEOUT_SECONDS=5
API_REQUEST_TIMEOUT_SECONDS=20
API_MAX_RETRIES=2
```

---

## 7. Testing Strategy

### Unit Tests (server/test-security.php)

**Validation Tests:**
- ✓ Valid emails, international emails, edge cases
- ✓ Invalid emails (no @, multiple @, spaces)
- ✓ Phone numbers: international, edge cases
- ✓ Text: UTF-8, Romanian diacritics, length limits
- ✓ URLs: http/https, invalid schemes
- ✓ Dates: ISO format, out-of-range
- ✓ Dropdowns: valid, invalid values
- ✓ Consent: yes/no variants

**File Upload Tests:**
- ✓ Valid PDF (with signature)
- ✓ Valid DOCX (zip structure)
- ✓ Invalid files: .php, .exe, .html
- ✓ Oversized files (> 5 MB)
- ✓ Corrupted files
- ✓ Archive bombs
- ✓ Files with active content (JavaScript, macros)

**Rate Limiting Tests:**
- ✓ Enforce limit after N requests
- ✓ Return 429 with Retry-After header
- ✓ Reset limit after time window expires
- ✓ Separate limits per endpoint

**Anti-Spam Tests:**
- ✓ Honeypot detection (bot fills, human doesn't)
- ✓ Form token validation
- ✓ Token expiration (10 minutes)
- ✓ Token reuse prevention
- ✓ Submission timing (too fast = rejection)

**Error Handling Tests:**
- ✓ Consistent JSON structure
- ✓ Proper HTTP status codes
- ✓ No stack trace exposure
- ✓ No credential exposure
- ✓ Request ID included

**Logging Tests:**
- ✓ Credentials never logged
- ✓ Tokens never logged
- ✓ API keys never logged
- ✓ CVs never logged
- ✓ Timestamps, request IDs included
- ✓ Logs stored outside public directory

### Integration Tests

- Contact form submission with validation
- Booking creation with rate limiting
- CV upload with file validation
- Duplicate submission prevention
- Concurrent booking requests
- Google Calendar timeout handling
- Jooble API failure handling

### Manual Tests

- Mobile form submission
- Keyboard navigation
- Screen reader compatibility
- Error message display
- Loading states
- Existing design preservation

---

## 8. Implementation Status

### Part 1: Security Framework Modules
- [ ] security-config.php
- [ ] security-validation.php
- [ ] security-rate-limit.php
- [ ] security-antispam.php
- [ ] security-file-upload.php
- [ ] security-error-handling.php
- [ ] security-logging.php
- [ ] security.php (master loader)
- [ ] Integration tests

### Part 2: Endpoint Integration
- [ ] /api/enquiries.php
- [ ] /api/booking-manager.php
- [ ] /api/analyze-cv.php
- [ ] /api/candidates/register.php
- [ ] /api/career-jobs.php
- [ ] /api/google-calendar.php

### Part 3: Frontend Integration
- [ ] RecruitmentForms.jsx - honeypot, tokens
- [ ] BookingPage - duplicate prevention
- [ ] CV Analyser - file size checks
- [ ] Candidate Registration - file validation

### Part 4: Testing
- [ ] Validation tests
- [ ] File upload tests
- [ ] Rate limiting tests
- [ ] Anti-spam tests
- [ ] Error handling tests
- [ ] Logging tests

### Part 5: Documentation
- [ ] SECURITY_IMPLEMENTATION.md
- [ ] Updated .env.example
- [ ] Turnstile setup guide
- [ ] Production deployment checklist

---

## 9. Security Best Practices Applied

### Validation
✓ Server-side validation (never rely on frontend)  
✓ Type checking (declare(strict_types=1))  
✓ Whitespace normalisation  
✓ UTF-8 encoding validation  
✓ Length limits on all text fields  
✓ Allowed-value validation for dropdowns  
✓ Email validation beyond regex  
✓ International phone format support  
✓ Romanian diacritics support  

### File Security
✓ Server-side MIME type detection (PHP Fileinfo)  
✓ File signature validation (magic bytes)  
✓ Dangerous file rejection (.php, .exe, .js, .html, macros)  
✓ Archive bomb prevention (size limits, complexity checks)  
✓ Random filename generation  
✓ Path traversal protection  
✓ Temporary file cleanup  
✓ Files stored outside public directory  
✓ No direct public URLs to CVs  

### Anti-Spam
✓ Honeypot fields (invisible to users)  
✓ Server-issued form tokens (not client-generated)  
✓ Submission timing checks (minimum delay)  
✓ Persistent rate limiting per endpoint  
✓ IP-based rate limiting (privacy-preserving)  
✓ Email-based rate limiting  
✓ Configurable limits and time windows  

### Error Handling
✓ Consistent JSON response structure  
✓ Proper HTTP status codes  
✓ User-friendly error messages  
✓ Request ID for tracking  
✓ Never expose stack traces  
✓ Never expose file paths  
✓ Never expose SQL statements  
✓ Never expose environment variables  
✓ Never expose credentials  
✓ Never expose PII of other users  
✓ Production error sanitisation  

### Logging & Monitoring
✓ Structured logging (timestamp, ID, endpoint, operation)  
✓ Sanitised diagnostic information  
✓ Never log passwords, tokens, API keys  
✓ Never log full PII payloads  
✓ Minimal PII in security records  
✓ Configurable retention  
✓ Automatic log rotation  
✓ Logs outside public directory  

### Database Security
✓ Prepared statements everywhere  
✓ PRAGMA secure_delete for sensitive data  
✓ Transaction support with rollback  
✓ Proper error handling  
✓ SQLite for consistency  

### API Security
✓ CORS checks (allow specific origins)  
✓ Configurable timeouts (connection + request)  
✓ Limited retries for transient errors  
✓ Exponential backoff support  
✓ Rate-limit header handling  
✓ Safe handling of malformed responses  
✓ Graceful service degradation  
✓ No duplicate operations on retries  

---

## 10. Remaining Manual Steps

Before production deployment:

1. **Configure Google OAuth:**
   - Register production redirect URI in Google Cloud Console
   - Complete OAuth authorization flow
   - Obtain and store refresh token

2. **Configure Cloudflare Turnstile (optional):**
   - Register site in Turnstile dashboard
   - Add TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY to .env
   - Set TURNSTILE_ENABLED=true

3. **Configure Logging:**
   - Create log directory outside public web root
   - Set APP_LOG_DIR in .env
   - Configure log retention policy

4. **Configure Rate Limits:**
   - Adjust per-endpoint limits based on expected usage
   - Monitor initial deployment for false positives

5. **Test Production Configuration:**
   - Verify all security controls active
   - Test error message display
   - Verify logs are sanitised
   - Test rate limiting under load

---

## 11. Files to Be Created

### Framework Modules (7 files)
1. dist/api/security-config.php (~150 lines)
2. dist/api/security-validation.php (~400 lines)
3. dist/api/security-rate-limit.php (~300 lines)
4. dist/api/security-antispam.php (~200 lines)
5. dist/api/security-file-upload.php (~350 lines)
6. dist/api/security-error-handling.php (~250 lines)
7. dist/api/security-logging.php (~250 lines)
8. dist/api/security.php (~50 lines, master loader)

### Integration Files
9. server/test-security.php (~800 lines, comprehensive tests)

### Documentation
10. SECURITY_IMPLEMENTATION.md (~800 lines, full documentation)

### Configuration
11. .env.example (updated with security variables)

---

## 12. References & Sources

- OWASP Top 10: https://owasp.org/Top10/
- OWASP Input Validation Cheat Sheet
- OWASP File Upload Cheat Sheet
- OWASP Error Handling Best Practices
- PHP Security Best Practices
- Cloudflare Turnstile Documentation

---

## 13. Next Steps

1. **Await agent completion** - Security framework implementation
2. **Review generated code** - Validate implementation quality
3. **Fix any issues** - Debug and test framework modules
4. **Begin endpoint integration** - Add security to all APIs
5. **Frontend integration** - Add honeypot, tokens, loading states
6. **Create test suite** - Comprehensive security tests
7. **Final documentation** - Complete SECURITY_IMPLEMENTATION.md
8. **User testing** - Verify UX and error messages
9. **Production readiness** - Final security review
10. **Deployment** - Follow checklist in documentation

---

Generated: 2026-12-08 14:02 UTC  
Agent Task ID: 2915aae5-9e7f-46cc-a341-5f1b55a0571e  
Status: In Progress - Awaiting Security Framework Implementation
