<?php
declare(strict_types=1);

require dirname(__DIR__) . '/public/api/candidate-registration.php';

function expect_career(mixed $actual, mixed $expected, string $label): void
{
    if ($actual !== $expected) {
        throw new RuntimeException($label . ' failed.');
    }
}

function remove_career_test_directory(string $directory): void
{
    foreach (new FilesystemIterator($directory) as $entry) {
        if ($entry->isDir() && !$entry->isLink()) {
            remove_career_test_directory($entry->getPathname());
        } else {
            unlink($entry->getPathname());
        }
    }
    rmdir($directory);
}

$directory = sys_get_temp_dir() . '/career-test-' . bin2hex(random_bytes(6));
mkdir($directory, 0700);
$settings = ['directory' => $directory, 'ttl' => 14400, 'key' => 'synthetic-test-key'];
$now = strtotime('2026-12-07T08:00:00Z');
$calls = 0;
$fixture = static function (string $key, array $queries) use (&$calls): array {
    expect_career($key, 'synthetic-test-key', 'Server-side provider authentication input');
    $calls += count($queries);
    $result = [];
    foreach (array_keys($queries) as $index => $category) {
        $id = (string) (9100 + $index);
        $link = 'https://ro.jooble.org/jdp/' . $id . '?source=fixture';
        $item = ['id' => $id, 'title' => 'Synthetic opportunity ' . $category, 'link' => $link,
            'snippet' => '<p>Example with <b>formatting</b></p><p>Second paragraph</p>'];
        $result[$category] = ['status' => 200, 'items' => [$item, [...$item, 'id' => (int) $id + 10]]];
    }
    return $result;
};

try {
    expect_career(array_keys(career_categories()), ['software-engineering', 'networking', 'cloud-security',
        'project-management', 'business-product', 'technical-leadership'], 'Six predefined categories');

    $cache = career_refresh_jooble($settings, $now, $fixture);
    $all = career_jobs_for_category($cache, 'all', $now, $settings['ttl']);
    expect_career($calls, 6, 'One upstream request per category');
    expect_career(array_column($all['jobs'], 'category'), array_keys(career_categories()), 'Diversified default listings');
    expect_career($all['jobs'][0]['snippet'], 'Example with formatting Second paragraph', 'Clean plain text');
    expect_career($all['jobs'][0]['company'], null, 'Absent company metadata');
    expect_career($all['jobs'][0]['salary'], null, 'Absent salary metadata');
    expect_career($all['jobs'][0]['link'], 'https://ro.jooble.org/jdp/9100?source=fixture', 'Original link');
    foreach (array_keys(career_categories()) as $category) {
        $result = career_jobs_for_category(career_refresh_jooble($settings, $now + 5, $fixture), $category, $now + 5, $settings['ttl']);
        expect_career(count($result['jobs']), 1, 'Duplicate URL removal');
        expect_career($result['jobs'][0]['category'], $category, 'Selected category');
    }
    expect_career($calls, 6, 'Fresh cached results across category changes');
    expect_career(career_pick_jobs([[$all['jobs'][0]], [$all['jobs'][0], $all['jobs'][1]]]),
        array_slice($all['jobs'], 0, 2), 'Duplicate ID removal across categories');

    $lock = fopen($directory . '/jooble-refresh.lock', 'c');
    flock($lock, LOCK_EX);
    try {
        $busy = career_refresh_jooble($settings, $now + 14400, $fixture);
        expect_career(career_jobs_for_category($busy, 'all', $now + 14400, $settings['ttl'])['status'],
            'refreshing', 'Parallel refresh deduplication');
        expect_career($calls, 6, 'Parallel request does not consume quota');
    } finally {
        fclose($lock);
    }

    $temporaryFailures = 0;
    $fail = static function (string $key, array $queries) use (&$temporaryFailures): array {
        $temporaryFailures += count($queries);
        return [];
    };
    $expired = career_refresh_jooble($settings, $now + 14400, $fail);
    expect_career(career_jobs_for_category($expired, 'all', $now + 14400, $settings['ttl'])['jobs'], [], 'Expired listings withheld');
    career_refresh_jooble($settings, $now + 14401, $fail);
    expect_career($temporaryFailures, 6, 'Retry cooldown');
    career_refresh_jooble($settings, $now + 14400 + 900, $fail);
    career_refresh_jooble($settings, $now + 14400 + 1800, $fail);
    expect_career($temporaryFailures, 12, 'Only one deferred retry per refresh window');

    expect_career(career_reserve_jooble_requests($directory, 80, $now + 20000), 62, 'Remaining internal budget');
    expect_career(career_reserve_jooble_requests($directory, 6, $now + 20000), 0, 'Daily cap of 80');
    expect_career(career_reserve_jooble_requests($directory, 6, career_utc_reset($now)), 6, 'UTC rollover');

    $nextDay = career_utc_reset($now) + 60;
    $denied = career_refresh_jooble($settings, $nextDay, static fn (string $key, array $queries): array =>
        array_fill_keys(array_keys($queries), ['status' => 403, 'items' => null]));
    expect_career($denied['reason'], 'authentication', 'Authentication failure handled without provider details');
    $blocked = career_refresh_jooble($settings, $nextDay + 1, $fixture);
    expect_career($blocked['reason'], 'authentication', 'Authentication cooldown');
    expect_career($calls, 6, 'Authentication failure does not trigger a retry per visitor');

    $quotaDate = career_utc_reset($nextDay) + 60;
    $quota = career_refresh_jooble($settings, $quotaDate, static fn (string $key, array $queries): array =>
        array_fill_keys(array_keys($queries), ['status' => 429, 'items' => null]));
    expect_career($quota['blockedUntil'], career_utc_reset($quotaDate), 'Provider quota cooldown');

    $challengeDate = career_utc_reset($quotaDate) + 60;
    $challenge = career_refresh_jooble($settings, $challengeDate, static fn (string $key, array $queries): array =>
        array_fill_keys(array_keys($queries), ['status' => 403, 'items' => null, 'challenged' => true]));
    $unavailable = career_jobs_for_category($challenge, 'all', $challengeDate, $settings['ttl']);
    expect_career($unavailable['status'], 'unavailable', 'Provider challenge leaves live results unavailable');
    expect_career($unavailable['reason'], 'access-restricted', 'Provider challenge diagnosis');
    career_refresh_jooble($settings, $challengeDate + 1, $fixture);
    expect_career($calls, 6, 'Provider challenge prevents an immediate retry');

    $policy = ['privacyVersion'=>privacy_terms()['version'], 'retention'=>30];
    $form = [
        'registrationConsent' => '1', 'privacyVersion' => $policy['privacyVersion'], 'fullName' => 'Example Candidate',
        'email' => 'example@example.test', 'currentLocation' => 'Romania', 'currentRole' => 'Engineer',
        'yearsOfExperience' => '0', 'additionalSkills' => 'Routing, accessibility',
    ];
    $profile = career_candidate_profile($form, $all['jobs'][0], $policy, $now);
    expect_career($profile['requestType'], 'INTERNAL_SUITABILITY_ASSESSMENT', 'Creates an internal request');
    expect_career($profile['privacyAcknowledgement']['accepted'], true, 'Mandatory acknowledgement');
    expect_career($profile['retentionConsent']['accepted'], false, 'Future contact is separate');
    $opted = career_candidate_profile([...$form,'futureContactConsent'=>'1'], $all['jobs'][0], $policy, $now);
    expect_career($opted['retentionConsent']['wording'], privacy_terms()['futureContact'], 'Opt-in wording recorded');
    expect_career($opted['futureContactUntil'] > $profile['expiresAt'], true, 'Separate purpose expiry');
    foreach ([['registrationConsent'=>'0','futureContactConsent'=>'1'], ['privacyVersion'=>'stale']] as $invalid) {
        try {
            career_candidate_profile([...$form,...$invalid], $all['jobs'][0], $policy, $now);
            throw new RuntimeException('An invalid acknowledgement was accepted.');
        } catch (InvalidArgumentException) { /* Expected rejection. */ }
    }
    expect_career($profile['additionalSkills'], 'Routing, accessibility', 'Additional skills persist');
    expect_career($profile['futureContactConsent'], false, 'Future contact opt-in defaults off');
    expect_career($profile['selectedOpportunityId'], $all['jobs'][0]['id'], 'Job metadata is from the server');
    expect_career($profile['expiresAt'], $now + 30 * 86400, 'Retention period');

    $folder = $directory . '/registration-' . str_repeat('a',32);
    mkdir($folder,0700);
    file_put_contents($folder . '/profile.json',json_encode($opted, JSON_THROW_ON_ERROR));
    file_put_contents($folder . '/cv.pdf','synthetic');
    career_purge_registrations($directory,$opted['assessmentExpiresAt']);
    $pool = json_decode(file_get_contents($folder . '/profile.json'),true);
    expect_career($pool['requestType'],'FUTURE_OPPORTUNITIES','Only the optional purpose remains');
    expect_career(isset($pool['selectedOpportunityId']),false,'Expired opportunity is removed');
    career_purge_registrations($directory,$opted['expiresAt']);
    expect_career(is_dir($folder),false,'Expired profile, lock and document are deleted');

    echo "Career Gallery cache, quota, provider and candidate profile tests passed.\n";
} finally {
    remove_career_test_directory($directory);
}
