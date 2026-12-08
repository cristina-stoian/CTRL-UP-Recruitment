<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . '/privacy-settings.php';

function cv_is_private(string $path): bool
{
    $root = realpath(($_SERVER['DOCUMENT_ROOT'] ?? '') ?: dirname(__DIR__));
    return $root !== false && $path !== $root && !str_starts_with($path, $root . DIRECTORY_SEPARATOR);
}

function cv_config(): ?array
{
    $path = realpath(getenv('CTRLUP_CONFIG_PATH') ?: dirname(__DIR__, 2) . '/ctrlup-config.php');
    if ($path === false || !is_file($path) || !cv_is_private($path)) {
        return null;
    }
    $config = require $path;
    return is_array($config) ? $config : null;
}

function cv_data_directory(string $path): string
{
    $parent = realpath(dirname($path));
    $name = basename($path);
    if ($parent === false || in_array($name, ['.', '..', ''], true)) {
        throw new RuntimeException('Invalid storage path.');
    }
    $directory = $parent . DIRECTORY_SEPARATOR . $name;
    if (!cv_is_private($directory) ||
        (!is_dir($directory) && !@mkdir($directory, 0700) && !is_dir($directory))) {
        throw new RuntimeException('Private storage is unavailable.');
    }
    $directory = realpath($directory);
    if ($directory === false || !cv_is_private($directory) || !is_writable($directory)) {
        throw new RuntimeException('Private storage is unavailable.');
    }
    return $directory;
}

/** Lock the ledger separately so updates can replace its data atomically. */
function cv_update_json(string $path, callable $update): mixed
{
    $lock = @fopen($path . '.lock', 'c');
    if ($lock === false) {
        throw new RuntimeException('Storage lock is unavailable.');
    }
    $temporary = false;
    try {
        if (!flock($lock, LOCK_EX)) {
            throw new RuntimeException('Storage lock failed.');
        }
        $records = [];
        if (is_file($path)) {
            $raw = @file_get_contents($path);
            $records = $raw === false ? null : json_decode($raw, true);
            if (!is_array($records)) {
                throw new RuntimeException('Invalid storage data.');
            }
        }
        $previous = $records;
        $result = $update($records);
        if ($records !== $previous) {
            $temporary = @tempnam(dirname($path), '.cv-');
            $json = json_encode($records);
            if ($temporary === false || $json === false
                || @file_put_contents($temporary, $json) !== strlen($json)
                || !@rename($temporary, $path)) {
                throw new RuntimeException('Storage update failed.');
            }
        }
        return $result;
    } finally {
        if ($temporary !== false && is_file($temporary)) {
            @unlink($temporary);
        }
        fclose($lock);
    }
}

/** Preserve the legacy counter format, IP hashing and daily limits. */
function cv_quota(array $settings, string $bucket, int $perIp, int $daily, bool $release = false): bool
{
    $date = date('Y-m-d', (int) ($_SERVER['REQUEST_TIME'] ?? time()));
    $path = $settings['data_dir'] . '/' . $bucket . '-' . $date . '.json';
    $key = hash('sha256', $settings['hash_salt'] . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'necunoscut'));
    $allowed = cv_update_json($path, static function (array &$usage) use ($key, $perIp, $daily, $release): bool {
        $total = (int) ($usage['_total'] ?? 0);
        $mine = (int) ($usage[$key] ?? 0);
        if (!$release && ($total >= $daily || $mine >= $perIp)) {
            return false;
        }
        $change = $release ? -1 : 1;
        $usage['_total'] = max(0, $total + $change);
        $usage[$key] = max(0, $mine + $change);
        return true;
    });

    // ISO dates make ageing safe without deleting today's active ledger or lock.
    $cutoff = date('Y-m-d', time() - 3 * 86400);
    foreach (glob($settings['data_dir'] . '/' . $bucket . '-*.json*') ?: [] as $old) {
        if (preg_match('/-(\d{4}-\d{2}-\d{2})\.json(?:\.lock)?$/', $old, $matches)
            && $matches[1] < $cutoff) {
            @unlink($old);
        }
    }
    return $allowed;
}

function cv_prune_consents(array &$records, int $now): void
{
    foreach ($records as $key => $record) {
        if (isset($record['expires_at']) && (int) $record['expires_at'] <= $now) {
            unset($records[$key]);
        }
    }
}

function cv_smtp(array $settings): PHPMailer
{
    $smtp = (array) ($settings['smtp'] ?? []);
    $host = (string) ($smtp['host'] ?? '');
    $user = (string) ($smtp['username'] ?? '');
    $password = (string) ($smtp['password'] ?? '');
    $port = (int) ($smtp['port'] ?? 465);
    $mode = $smtp['encryption'] ?? 'smtps';
    $autoload = realpath((string) ($settings['composer_autoload'] ?? dirname(__DIR__, 2) . '/vendor/autoload.php'));
    if (!preg_match('/^[a-z0-9.-]+$/i', $host) || !filter_var($user, FILTER_VALIDATE_EMAIL)
        || $password === '' || str_contains($password, 'REPLACE_WITH') ||
        ($port < 1 || $port > 65535) || !in_array($mode, ['smtps', 'starttls'], true)
        || $autoload === false || !is_file($autoload) || !cv_is_private($autoload)) {
        throw new RuntimeException('SMTP configuration is incomplete.');
    }
    require_once $autoload;

    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $host;
    $mail->Port = $port;
    $mail->SMTPAuth = true;
    $mail->Username = $user;
    $mail->Password = $password;
    $mail->SMTPSecure = $mode === 'smtps' ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Timeout = 12;
    $mail->Timelimit = 20;
    $mail->CharSet = 'UTF-8';
    $mail->setFrom($user, 'CTRL-UP');
    $mail->addAddress('contact@ctrl-up.ro');
    $mail->Subject = 'New candidate CV submission | CTRL-UP';
    return $mail;
}

function cv_share(array $settings, string $pdf, string $filename): array
{
    // A client cannot pass a recipient or activate this path without both consents.
    if (($_POST['consent'] ?? '') !== 'da' || ($_POST['share_cv_with_ctrlup'] ?? '') !== '1') {
        return ['status' => 'not_requested'];
    }

    $retentionDays = filter_var($settings['cv_retention_days'] ?? null, FILTER_VALIDATE_INT);
    if (!privacy_candidate_enabled($settings) || $retentionDays === false || $retentionDays < 1) {
        return ['status' => 'unavailable'];
    }

    $key = hash_hmac('sha256', "cv-share\0" . $pdf, (string) $settings['hash_salt']);
    $ledger = $settings['data_dir'] . '/cv-consents.json';
    try {
        $mail = cv_smtp($settings);
        $now = time();
        $reference = 'CV-' . strtoupper(bin2hex(random_bytes(8)));
        $version = privacy_terms()['version'];
        $expires = (new DateTimeImmutable('@' . $now))->add(new DateInterval('P' . $retentionDays . 'D'));
        $safeName = preg_replace('/[^a-zA-Z0-9._ -]+/', '_', basename(str_replace('\\', '/', $filename)));
        $safeName = trim(substr(preg_replace('/\.pdf$/i', '', $safeName), 0, 96), " ._") ?: 'cv';
        $safeName .= '.pdf';
        $mail->Body = "A candidate has voluntarily submitted their CV to CTRL-UP and agreed to be contacted about relevant career opportunities.\n\n"
            . 'Submitted (UTC): ' . gmdate('c', $now) . "\n"
            . "Reference: $reference\nOriginal file: $safeName\n"
            . "Consent: candidate explicitly opted in to CV sharing and relevant career contact.\n"
            . "Consent wording version: $version\n"
            . 'Retention review (UTC): ' . $expires->format('c') . "\n";
        $mail->addStringAttachment($pdf, $safeName, PHPMailer::ENCODING_BASE64, 'application/pdf');

        $status = cv_update_json($ledger, static function (array &$records) use ($key, $now, $reference, $version, $settings, $expires): string {
            cv_prune_consents($records, $now);
            if (isset($records[$key])) {
                return ($records[$key]['status'] ?? '') === 'sent' ? 'duplicate' : 'unconfirmed';
            }
            if (!cv_quota($settings, 'share-usage', (int) ($settings['share_limit_per_ip_per_day'] ?? 3),
                (int) ($settings['share_limit_total_per_day'] ?? 30))) {
                return 'rate_limited';
            }
            $records[$key] = [
                'reference' => $reference,
                'consented_at' => gmdate('c', $now),
                'expires_at' => $expires->getTimestamp(),
                'purpose' => 'career_opportunities',
                'consent_version' => $version,
                'analysis_consent' => privacy_decision('aiAnalysis',true,$now),
                'sharing_consent' => privacy_decision('cvSharing',true,$now),
                'status' => 'pending',
            ];
            return 'pending';
        });
        if ($status !== 'pending') {
            return ['status' => $status];
        }
    } catch (Throwable $error) {
        error_log('CTRL-UP CV sharing preparation failed.');
        return ['status' => 'unavailable'];
    }

    // Reserve before SMTP to guard against concurrent retries and ambiguous acknowledgements.
    $status = 'unconfirmed';
    try {
        if ($mail->send()) {
            $status = 'sent';
        }
    } catch (Throwable $error) {
        error_log('CTRL-UP CV SMTP submission was not confirmed.');
    }
    try {
        cv_update_json($ledger, static function (array &$records) use ($key, $reference, $status): void {
            if (($records[$key]['reference'] ?? '') === $reference) {
                $records[$key]['status'] = $status;
            }
        });
    } catch (Throwable $error) {
        error_log('CTRL-UP could not update a CV sharing receipt.');
    }

    return ['status' => $status, 'reference' => $reference];
}
