<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(1);
umask(0077);
$root = realpath($argv[1] ?? dirname(__DIR__) . '/public');
if (!$root || !is_file($root . '/api/recruitment.php')) exit(1);
$_SERVER['DOCUMENT_ROOT'] = $root;
require $root . '/api/recruitment.php';
$settings = recruitment_settings();
$failed = false;
foreach ([true,false] as $candidate) {
    $db = recruitment_db($settings,$candidate);
    // Apply the reviewed schedule to older business/contact records created without an expiry.
    if (privacy_policy($settings)) {
        $db->prepare("UPDATE submissions SET expires = CAST(strftime('%s',submitted) AS INTEGER) + ?
            WHERE expires IS NULL AND category != 'TALENT_NETWORK'")->execute([privacy_enquiry_days($settings) * 86400]);
    }
    $db->prepare('DELETE FROM submissions WHERE expires <= ?')->execute([time()]);
    $pending = $db->query('SELECT reference FROM submissions WHERE notified=0 ORDER BY submitted LIMIT 50')->fetchAll(PDO::FETCH_COLUMN);
    foreach ($pending as $reference) {
        try { recruitment_notify($db,$settings,$reference); }
        catch (Throwable) { $failed = true; break; }
    }
}
exit((int)$failed);
