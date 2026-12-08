<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli' || $argc !== 2) {
    if (PHP_SAPI !== 'cli') {
        http_response_code(404);
    }
    echo "Usage: php purge-cv-consents.php /absolute/path/to/public_html\n";
    exit(1);
}

$root = realpath($argv[1]);
if ($root === false || !is_file($root . '/api/cv-sharing.php')) {
    fwrite(STDERR, "CV analyser web root could not be located.\n");
    exit(1);
}
$_SERVER['DOCUMENT_ROOT'] = $root;
require $root . '/api/cv-sharing.php';

try {
    $config = cv_config();
    if ($config === null) {
        throw new RuntimeException('Private configuration is missing.');
    }
    $directory = cv_data_directory((string) ($config['data_dir'] ?? dirname($root) . '/ctrlup-data'));
    $purged = cv_update_json($directory . '/cv-consents.json', static function (array &$records): int {
        $count = count($records);
        cv_prune_consents($records, time());
        return $count - count($records);
    });
    echo "Expired consent records removed: $purged\n";
} catch (RuntimeException $error) {
    fwrite(STDERR, "Could not purge private CV consent records. Check the configuration.\n");
    exit(1);
}
