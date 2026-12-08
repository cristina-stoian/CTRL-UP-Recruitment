<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
ini_set('display_errors', '0');
ini_set('zend.exception_ignore_args', '1');
umask(0077);

$action = $argv[1] ?? '';
$root = realpath($argv[2] ?? dirname(__DIR__) . '/public');
if (!in_array($action, ['refresh', 'purge'], true) || !$root || !is_file($root . '/api/candidate-registration.php')) {
    fwrite(STDERR, "Usage: php career-maintenance.php refresh|purge /absolute/document/root\n");
    exit(1);
}
$_SERVER['DOCUMENT_ROOT'] = $root;
require $root . '/api/candidate-registration.php';

try {
    $now = time();
    if ($action === 'purge') {
        $removed = career_purge_registrations(career_candidate_directory(), $now);
        echo "Expired registrations removed: $removed\n";
        exit;
    }
    $settings = career_jooble_settings();
    if ($settings === null) {
        fwrite(STDERR, "Jooble settings require a Romanian API key and a confirmed cache duration.\n");
        exit(1);
    }
    $cache = career_refresh_jooble($settings, $now);
    $result = career_jobs_for_category($cache, 'all', time(), $settings['ttl']);
    echo json_encode(['status' => $result['status'], 'reason' => $result['reason'],
        'jobCount' => count($result['jobs']), 'checkedAt' => $result['fetchedAt']], JSON_THROW_ON_ERROR) . "\n";
    exit((int) !in_array($result['status'], ['ready', 'empty'], true));
} catch (Throwable) {
    fwrite(STDERR, "Career Gallery maintenance could not complete. Check the private configuration and storage permissions.\n");
    exit(1);
}
