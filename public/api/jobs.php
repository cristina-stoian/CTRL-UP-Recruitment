<?php
declare(strict_types=1);

require_once __DIR__ . '/candidate-registration.php';

career_http_headers();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    career_reply(405, ['status' => 'unavailable']);
}
$category = $_GET['category'] ?? 'all';
$allowedParams = ['category', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
if (!is_string($category) || ($category !== 'all' && !array_key_exists($category, career_categories()))
    || array_diff(array_keys($_GET), $allowedParams) || array_filter($_GET, 'is_array')) {
    career_reply(400, ['status' => 'invalid-category']);
}

$unavailable = ['category' => $category, 'status' => 'unavailable', 'jobs' => [],
    'fetchedAt' => null, 'expiresAt' => null, 'registration' => ['enabled' => false]];
try {
    $settings = career_jooble_settings();
    if ($settings === null) {
        career_reply(503, [...$unavailable, 'reason' => 'unconfigured']);
    }
    ignore_user_abort(true);
    $now = time();
    $cache = career_refresh_jooble($settings, $now);
    $result = career_jobs_for_category($cache, $category, time(), $settings['ttl']);
    if ($result['status'] === 'refreshing') {
        header('Retry-After: 2');
    }
    if ($result['status'] === 'unavailable' && $result['reason'] === 'quota') {
        header('Retry-After: ' . max(1, career_utc_reset(time()) - time()));
    }
    $status = match ($result['status']) {
        'refreshing' => 202,
        'unavailable' => 503,
        default => 200,
    };
    career_reply($status, ['category' => $category, ...$result,
        'registration' => $result['jobs'] ? career_registration_public_settings() : ['enabled' => false]]);
} catch (Throwable) {
    career_reply(503, $unavailable);
}
