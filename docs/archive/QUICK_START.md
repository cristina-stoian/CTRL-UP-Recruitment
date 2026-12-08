# Quick Start Checklist

## Pre-Implementation Verification

Run this test first to ensure everything is configured:

```bash
cd /path/to/CTRL-UP-React
php server/test-setup.php
```

Expected output: **14 tests pass** (1 fails because .env not configured - this is OK)

---

## Step 1: Obtain OAuth Credentials (5 minutes)

✅ **Already Done**: Google Cloud Project and OAuth app created  
✅ **Already Done**: Calendar ID configured (`contact@ctrl-up.ro`)

### What You Need to Do:

1. **Get OAuth Client Secret**:
   - Visit: https://console.cloud.google.com/
   - Project: Select `YOUR_GOOGLE_PROJECT_ID`
   - Go to: Credentials → OAuth 2.0 Client IDs
   - Click: Web application client
   - Copy: **Client Secret** value
   - ⚠️ **IMPORTANT**: This is sensitive - never commit to git

2. **Decide on Redirect URI**:
   - **Local Development**: `http://localhost:5173/api/google-oauth-setup.php`
   - **Production**: `https://ctrl-up.ro/dist/api/google-oauth-setup.php`

---

## Step 2: Local Testing (10 minutes)

### Set Environment Variables

```bash
export GOOGLE_CLIENT_SECRET="<secret-from-google-console>"
export GOOGLE_REDIRECT_URI="http://localhost:5173/api/google-oauth-setup.php"
export GOOGLE_CLIENT_ID="YOUR_GOOGLE_CLIENT_ID"
export GOOGLE_CALENDAR_ID=YOUR_CALENDAR_ID
export BOOKING_ENABLED=false
```

### Start Development Server

```bash
npm run dev
```

### Get OAuth Token

1. Visit: `http://localhost:5173/api/google-oauth-setup.php?action=auth-url`
2. Click authorization URL
3. Sign in with: `contact@ctrl-up.ro`
4. Grant calendar access when prompted
5. **Copy**: The refresh token from response

### Save for Later

```bash
# Save the refresh token - you'll need it for production
# GOOGLE_REFRESH_TOKEN=1//0gUX...your-long-refresh-token...
```

### Test Booking API

```bash
# Check availability
curl "http://localhost:5173/api/booking/availability?date=2024-12-20"

# Create test booking
curl -X POST "http://localhost:5173/api/booking-manager.php" \
  -H "Content-Type: application/json" \
  -d '{
    "visitorName": "Test User",
    "visitorEmail": "test@example.com",
    "company": "Test Company",
    "purpose": "recruitment",
    "meetingStart": 1703089200
  }'
```

---

## Step 3: Production Deployment (20 minutes)

### 1. Update Google Cloud Redirect URI

1. Visit: https://console.cloud.google.com/
2. Project: `YOUR_GOOGLE_PROJECT_ID`
3. Go to: Credentials → OAuth 2.0 Client IDs
4. Edit: Web application
5. Add to **Authorized Redirect URIs**:
   ```
   https://ctrl-up.ro/dist/api/google-oauth-setup.php
   ```
6. Save changes
7. Wait 30 seconds for propagation

### 2. Deploy Code to Hostinger

```bash
# Option A: Git push (if .env is in .gitignore)
git add .
git commit -m "Add Google Calendar integration"
git push

# Option B: Manual upload via SFTP
# Upload these files to public_html/ctrl-up-react:
# - dist/api/google-calendar.php
# - dist/api/booking-manager.php
# - dist/api/google-oauth-setup.php
# - server/booking-reminders.php
# - .env.example (reference only)
```

### 3. Create Production .env

SSH into Hostinger:

```bash
ssh your-account@your-hosting.com
cd public_html/ctrl-up-react

# Create .env from .env.example
cp .env.example .env

# Edit .env with your favorite editor (nano, vi, etc.)
nano .env

# Add these variables:
GOOGLE_CLIENT_SECRET=<your-secret>
GOOGLE_REDIRECT_URI=https://ctrl-up.ro/dist/api/google-oauth-setup.php
GOOGLE_REFRESH_TOKEN=<refresh-token-from-local-testing>
BOOKING_ENABLED=true

# Save and exit (Ctrl+O, Enter, Ctrl+X in nano)
```

### 4. Verify Composer Dependencies

```bash
cd server
php /opt/homebrew/bin/composer update  # or just: composer update
```

### 5. Test Production Setup

Visit in your browser:
```
https://ctrl-up.ro/dist/api/google-oauth-setup.php?action=status
```

Expected response shows:
```json
{
  "googleConfigured": true,
  "refreshTokenSet": true,
  "calendarStatus": {
    "connected": true,
    "calendarId": "contact@ctrl-up.ro"
  },
  "bookingStatus": {
    "enabled": true,
    "timezone": "Europe/Bucharest"
  }
}
```

### 6. Set Up Cron Job for Reminders

In Hostinger Control Panel:

1. Go to: Advanced → Cron Jobs
2. Click: **Add Cron Job**
3. Configure:
   - **Command**: `php /home/your-account/public_html/ctrl-up-react/server/booking-reminders.php`
   - **Frequency**: Every 5 minutes (`*/5 * * * *`)
   - **Email**: `contact@ctrl-up.ro` (error notifications)
4. Click: **Add**

Replace `/home/your-account/` with your actual Hostinger account path.

---

## Step 4: Testing in Production (10 minutes)

### Schedule Test Booking

1. Visit: `https://ctrl-up.ro/book-a-call.html`
2. Check availability for tomorrow
3. Book a meeting at 10:00 AM
4. Verify:
   - ✅ Booking confirmation email received
   - ✅ Internal notification to `contact@ctrl-up.ro`
   - ✅ Google Calendar event created
   - ✅ Google Meet URL in email
   - ✅ Calendar shows booking

### Test Reminders (Optional)

Schedule a meeting for tomorrow at 10:00 AM, then:

```bash
# SSH into Hostinger
ssh your-account@your-hosting.com

# Run reminder job manually to test
php public_html/ctrl-up-react/server/booking-reminders.php

# Check email - should receive reminder 24 hours before meeting
```

### Test Cancellation

1. Click "Cancel meeting" link in confirmation email
2. Verify:
   - ✅ Cancellation email received
   - ✅ Calendar event deleted
   - ✅ Internal notification sent

---

## Troubleshooting Quick Links

**Issue**: Setup endpoint shows "unavailable"  
**Solution**: Check all `.env` variables are set correctly

**Issue**: OAuth authorization fails  
**Solution**: Verify `GOOGLE_REDIRECT_URI` matches Google Cloud settings

**Issue**: No Google Meet link  
**Solution**: Wait a few seconds - conference creation is async

**Issue**: Reminders not sent  
**Solution**: Check cron job in Hostinger - run manually with `php booking-reminders.php`

**Issue**: Double-booking occurs  
**Solution**: Rare race condition - see GOOGLE_CALENDAR_SETUP.md for details

---

## Configuration Files Reference

### Critical Files Created

| File | Purpose | Size |
|------|---------|------|
| `dist/api/google-calendar.php` | Core API | 19KB |
| `dist/api/booking-manager.php` | Endpoints | 14KB |
| `dist/api/google-oauth-setup.php` | Setup | 7KB |
| `server/booking-reminders.php` | Reminders | 4KB |
| `server/test-setup.php` | Verification | 6KB |
| `GOOGLE_CALENDAR_SETUP.md` | Full guide | 22KB |
| `IMPLEMENTATION_SUMMARY.md` | Summary | 12KB |

### Configuration Updates

- `.env.example` - Extended with Google Calendar vars
- `server/composer.json` - Added google/apiclient

### No Files Modified (Preserved)

- Existing booking interface
- Existing navigation
- Existing SMTP configuration
- Existing CV Analyser
- Existing Jooble integration
- All frontend code

---

## Support Resources

📖 **Full Setup Guide**: Read `GOOGLE_CALENDAR_SETUP.md` for:
- Detailed OAuth setup
- Troubleshooting
- API documentation
- Hostinger-specific instructions

🧪 **Verification**: Run `server/test-setup.php` anytime to verify setup

✅ **Status Endpoint**: Visit `google-oauth-setup.php?action=status` to check health

---

## Expected Timeline

- **Local Testing**: ~15 minutes
- **Code Deployment**: ~5 minutes
- **Hostinger Configuration**: ~10 minutes
- **Production Testing**: ~10 minutes
- **Total**: ~40 minutes

---

## Post-Deployment Maintenance

### Weekly
- [ ] Check Hostinger cron job logs for errors
- [ ] Verify test bookings work

### Monthly
- [ ] Review booking database for issues
- [ ] Check calendar for manual conflicts

### Quarterly
- [ ] Review Google Calendar for accumulation
- [ ] Test reschedule and cancel flows

### Annually (Testing Mode)
- [ ] Refresh OAuth token before it expires (7-day testing mode limit)
- [ ] Or move to Production mode if going live

---

**Next Step**: Run `php server/test-setup.php` to verify everything is ready!
