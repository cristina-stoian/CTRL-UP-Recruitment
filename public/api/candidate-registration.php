<?php
declare(strict_types=1);

require_once __DIR__ . '/career-jobs.php';

const CAREER_CV_MAX_BYTES = 5 * 1024 * 1024;

/** Prefer explicitly configured environment variables, then private PHP configuration. */
function career_candidate_setting(string $env, string $key, array $config): string
{
    $value = getenv($env);
    return $value !== false ? $value : (string) ($config[$key] ?? '');
}

function career_candidate_directory(): string
{
    $config = cv_config() ?? [];
    return career_private_directory(career_candidate_setting(
        'CTRLUP_CANDIDATE_DATA_DIR', 'candidate_data_dir', $config
    ));
}

function career_registration_settings(): ?array
{
    $config = cv_config() ?? [];
    if (career_candidate_setting('CTRLUP_JOOBLE_REGISTRATION_ENABLED', 'jooble_registration_enabled', $config) !== '1'
        || !privacy_candidate_enabled($config)) {
        return null;
    }
    $retention = filter_var(career_candidate_setting('CTRLUP_CANDIDATE_RETENTION_DAYS', 'candidate_retention_days', $config), FILTER_VALIDATE_INT);
    $version = trim(career_candidate_setting('CTRLUP_CANDIDATE_PRIVACY_VERSION', 'candidate_privacy_version', $config));
    $salt = career_candidate_setting('CTRLUP_CANDIDATE_HASH_SALT', 'candidate_hash_salt', $config);
    $origins = array_filter(array_map('trim', explode(',', career_candidate_setting('CTRLUP_CANDIDATE_ORIGINS', 'candidate_origins', $config))));
    if ($retention === false || $retention < 1 || $retention > 3650 || strlen($salt) < 32 || stripos($salt, 'REPLACE_WITH') !== false
        || $version !== privacy_terms()['version'] || !$origins) {
        return null;
    }
    foreach ($origins as $origin) {
        $local = PHP_SAPI === 'cli-server' && preg_match('~\Ahttp://(?:localhost|127\.0\.0\.1):\d+\z~', $origin);
        if (!$local && !preg_match('~\Ahttps://[a-z0-9.-]+(?::\d+)?\z~i', $origin)) {
            return null;
        }
    }
    try {
        return ['data_dir' => career_candidate_directory(), 'retention' => $retention,
            'privacyVersion' => $version, 'hash_salt' => $salt, 'origins' => $origins];
    } catch (RuntimeException) {
        return null;
    }
}

function career_registration_public_settings(): array
{
    $settings = career_registration_settings();
    return ['enabled' => $settings !== null, 'retentionDays' => $settings['retention'] ?? null,
        'privacyVersion' => $settings['privacyVersion'] ?? null];
}

function career_candidate_text(array $form, string $key, int $length, bool $required = false): string
{
    $value = $form[$key] ?? '';
    if (!is_string($value) || !mb_check_encoding($value, 'UTF-8')) {
        throw new InvalidArgumentException('Check your registration details and try again.');
    }
    $value = trim($value);
    if (($required && $value === '') || mb_strlen($value, 'UTF-8') > $length
        || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value)) {
        throw new InvalidArgumentException('Check your registration details and try again.');
    }
    return $value;
}

function career_candidate_profile(array $form, array $job, array $settings, int $now): array
{
    if (($form['registrationConsent'] ?? '') !== '1'
        || ($form['privacyVersion'] ?? '') !== $settings['privacyVersion']) {
        throw new InvalidArgumentException('Review the Privacy Notice and confirm your registration.');
    }
    $future = $form['futureContactConsent'] ?? '0';
    if (!in_array($future, ['0', '1'], true)) {
        throw new InvalidArgumentException('Check your contact preferences.');
    }
    $email = career_candidate_text($form, 'email', 254, true);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new InvalidArgumentException('Enter a valid email address.');
    }
    $phone = career_candidate_text($form, 'phone', 40);
    if ($phone !== '' && !preg_match('/\A[+0-9][0-9 .()-]{5,39}\z/', $phone)) {
        throw new InvalidArgumentException('Enter a valid phone number.');
    }
    $linkedin = career_candidate_text($form, 'linkedin', 500);
    if ($linkedin !== '' && (!career_job_link($linkedin) || parse_url($linkedin, PHP_URL_SCHEME) !== 'https'
        || !preg_match('/(?:\A|\.)linkedin\.com\z/i', (string) parse_url($linkedin, PHP_URL_HOST)))) {
        throw new InvalidArgumentException('Enter a valid LinkedIn profile URL.');
    }
    $yearsValue = career_candidate_text($form, 'yearsOfExperience', 6, true);
    $years = filter_var($yearsValue, FILTER_VALIDATE_FLOAT);
    if ($years === false || !is_finite($years) || $years < 0 || $years > 80) {
        throw new InvalidArgumentException('Enter years of experience between 0 and 80.');
    }

    $assessmentEnd = $now + $settings['retention'] * 86400;
    $poolEnd = $future === '1' ? (new DateTimeImmutable('@' . $now))->modify('+12 months')->getTimestamp() : null;
    return [
        'selectedOpportunityId' => $job['id'],
        'selectedOpportunityTitle' => $job['title'],
        'selectedOpportunityCompany' => $job['company'],
        'selectedOpportunityLocation' => $job['location'],
        'selectedOpportunityUrl' => $job['link'],
        'selectedOpportunitySource' => $job['source'],
        'selectedOpportunityCategory' => $job['category'],
        'registrationTimestamp' => gmdate(DATE_ATOM, $now),
        'requestType' => 'INTERNAL_SUITABILITY_ASSESSMENT',
        'assessmentExpiresAt' => $assessmentEnd,
        'expiresAt' => max($assessmentEnd, $poolEnd ?? 0),
        'futureContactUntil' => $poolEnd,
        'privacyAcknowledgement' => privacy_decision('acknowledgement', true, $now),
        'retentionConsent' => privacy_decision('futureContact', $future === '1', $now),
        'fullName' => career_candidate_text($form, 'fullName', 160, true),
        'email' => $email,
        'phone' => $phone,
        'linkedin' => $linkedin,
        'currentLocation' => career_candidate_text($form, 'currentLocation', 160, true),
        'currentRole' => career_candidate_text($form, 'currentRole', 160, true),
        'yearsOfExperience' => $years,
        'additionalSkills' => career_candidate_text($form, 'additionalSkills', 1600),
        'message' => career_candidate_text($form, 'message', 2400),
        'registrationConsent' => true,
        'futureContactConsent' => $future === '1',
        'privacyVersion' => $settings['privacyVersion'],
        'cv' => 'cv.pdf',
    ];
}

function career_candidate_pdf(mixed $upload): string
{
    if (!is_array($upload) || !is_int($upload['error'] ?? null)) {
        throw new InvalidArgumentException('Choose a PDF CV to upload.');
    }
    if (in_array($upload['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
        throw new InvalidArgumentException('Your CV must be 5 MB or smaller.', 413);
    }
    $temporary = $upload['tmp_name'] ?? null;
    if ($upload['error'] !== UPLOAD_ERR_OK || !is_string($temporary) || !is_uploaded_file($temporary)) {
        throw new InvalidArgumentException('The upload could not be completed. Choose a PDF and try again.');
    }
    $size = @filesize($temporary);
    if ($size !== false && $size > CAREER_CV_MAX_BYTES) {
        throw new InvalidArgumentException('Your CV must be 5 MB or smaller.', 413);
    }
    $pdf = $size ? @file_get_contents($temporary, false, null, 0, CAREER_CV_MAX_BYTES + 1) : false;
    if ($pdf === false || strlen($pdf) !== $size || !preg_match('/\A%PDF-\d\.\d[\r\n]/', $pdf)
        || (new finfo(FILEINFO_MIME_TYPE))->buffer($pdf) !== 'application/pdf'
        || !preg_match('/%%EOF[\x00\x09\x0a\x0c\x0d\x20]*\z/', substr($pdf, -2048))) {
        throw new InvalidArgumentException('Please upload a valid PDF CV.');
    }
    return $temporary;
}

function career_remove_registration(string $directory): void
{
    @unlink($directory . '/cv.pdf');
    @unlink($directory . '/profile.json');
    @unlink($directory . '/profile.json.lock');
    @rmdir($directory);
}

function career_store_registration(string $directory, array $profile, string $cv): string
{
    $reference = bin2hex(random_bytes(16));
    $staging = $directory . '/.pending-' . $reference;
    if (!@mkdir($staging, 0700)) {
        throw new RuntimeException('Candidate storage is unavailable.');
    }
    $stored = false;
    try {
        $json = json_encode([...$profile, 'reference' => $reference], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        if (@file_put_contents($staging . '/profile.json', $json, LOCK_EX) !== strlen($json)
            || !@chmod($staging . '/profile.json', 0600)
            || !@move_uploaded_file($cv, $staging . '/cv.pdf') || !@chmod($staging . '/cv.pdf', 0600)
            || !@rename($staging, $directory . '/registration-' . $reference)) {
            throw new RuntimeException('Candidate registration could not be stored.');
        }
        $stored = true;
        return $reference;
    } finally {
        if (!$stored) {
            career_remove_registration($staging);
        }
    }
}

function career_purge_registrations(string $directory, int $now): int
{
    $removed = 0;
    foreach (new DirectoryIterator($directory) as $entry) {
        if ($entry->isLink() || !$entry->isDir()
            || !preg_match('/\A(registration-|\.pending-)[0-9a-f]{32}\z/', $entry->getFilename(), $matches)) {
            continue;
        }
        $path = $entry->getPathname();
        $modified = @filemtime($path);
        if ($matches[1] === '.pending-') {
            $expired = $modified !== false && $modified < $now - 86400;
        } else {
            $raw = @file_get_contents($path . '/profile.json');
            $profile = $raw === false ? null : json_decode($raw, true);
            $expired = isset($profile['expiresAt']) && is_int($profile['expiresAt']) && $profile['expiresAt'] <= $now;
            if (!$expired && ($profile['requestType'] ?? '') === 'INTERNAL_SUITABILITY_ASSESSMENT'
                && ($profile['assessmentExpiresAt'] <= $now || ($profile['futureContactConsent'] && $profile['futureContactUntil'] <= $now))) {
                cv_update_json($path . '/profile.json', static function (array &$record) use ($now): void {
                    if (($record['assessmentExpiresAt'] ?? PHP_INT_MAX) <= $now) {
                        foreach (array_keys($record) as $key) {
                            if (str_starts_with($key, 'selectedOpportunity')) unset($record[$key]);
                        }
                        $record['requestType'] = 'FUTURE_OPPORTUNITIES';
                    }
                    if (($record['futureContactUntil'] ?? PHP_INT_MAX) <= $now) $record['futureContactConsent'] = false;
                });
            }
        }
        if ($expired) {
            career_remove_registration($path);
            $removed += (int) !is_dir($path);
        }
    }
    return $removed;
}
