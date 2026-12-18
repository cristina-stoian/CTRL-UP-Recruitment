<?php
declare(strict_types=1);

// Merge these settings into your private legacy ctrlup-config.php.
// Keep existing values for model, API version and analysis limits if already configured.
return [
    'operations_staging' => false,
    'anthropic_api_key' => 'REPLACE_WITH_ANTHROPIC_API_KEY',
    'hash_salt' => 'REPLACE_WITH_RANDOM_PRIVATE_SALT',
    'model' => 'claude-haiku-5-5',
    'api_version' => '2026-10-21',
    // Staging-only compatibility for AI analysis without CV sharing. Keep false in production.
    'cv_allow_active_pdf_analysis' => false,
    'limit_per_ip_per_day' => 5,
    'limit_total_per_day' => 200,
    'data_dir' => __DIR__ . '/ctrlup-data',
    'composer_autoload' => __DIR__ . '/vendor/autoload.php',
    'allowed_origins' => ['https://ctrl-up.ro', 'https://www.ctrl-up.ro'],

    // Jooble Romania. Supply the private key and the approved cache lifetime in seconds.
    'jooble_api_key' => '',
    'jooble_cache_ttl_seconds' => null,
    'jooble_cache_dir' => __DIR__ . '/ctrlup-data',

    // Candidate assessments. Enable only after configuring private storage and the reviewed policy.
    'jooble_registration_enabled' => false,
    'candidate_data_dir' => __DIR__ . '/ctrlup-data/candidates',
    'candidate_retention_days' => null,
    'candidate_privacy_version' => '',
    'candidate_hash_salt' => 'REPLACE_WITH_RANDOM_PRIVATE_SALT_AT_LEAST_32_CHARACTERS',
    'candidate_origins' => '', // Comma-separated exact origins, e.g. https://recruitment.example

    // Publish only the fields below after legal and infrastructure review.
    'candidate_privacy_approved' => false,
    'privacy_policy' => [
        'approved_version' => '',
        'effective_date' => '', // YYYY-MM-DD
        'controller' => '', 'address' => '', 'hosting' => '',
        'transfers' => '', 'provider_retention' => '',
    ],
    'enquiry_retention_days' => 365,
    // Direct Google Calendar booking, staging only. Keep real values outside the repository.
    'google_booking' => [
        'enabled' => false,
        'origin' => 'https://staging.ctrl-up.ro',
        'client_id' => '', 'client_secret' => '', 'refresh_token' => '',
        'calendar_id' => '', // Dedicated staging calendar, not primary or production.
        'blocking_calendar_ids' => [],
        'management_key' => '', // Generate privately with openssl rand -hex 32.
        'test_email' => '', // Only this attendee can be booked on staging.
        'horizon_days' => 30, 'notice_minutes' => 120,
        'email_enabled' => false, // Enable after verifying SMTP and installing private worker.
    ],
    'cv_retention_days' => null, // Set an approved positive number before enabling sharing.
    'share_limit_per_ip_per_day' => 3,
    'share_limit_total_per_day' => 30,
    'smtp' => [
        'host' => 'smtp.hostinger.com',
        'port' => 465,
        'encryption' => 'smtps', // Or port 587 with 'starttls'.
        'username' => 'REPLACE_WITH_MAILBOX_EMAIL',
        'password' => 'REPLACE_WITH_SMTP_PASSWORD',
    ],
];
