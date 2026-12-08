<?php
declare(strict_types=1);

require_once __DIR__ . '/candidate-registration.php';

function recruitment_settings(): array
{
    $settings = cv_config();
    if (!$settings || strlen($settings['hash_salt'] ?? '') < 16
        || str_starts_with($settings['hash_salt'], 'REPLACE_WITH')) {
        throw new RuntimeException('Private configuration required.');
    }
    $base = cv_data_directory($settings['data_dir'] ?? dirname(__DIR__, 2) . '/ctrlup-data');
    $settings['data_dir'] = career_private_directory($base . '/recruitment');
    return $settings;
}

function recruitment_db(array $settings, bool $candidate): PDO
{
    $file = $settings['data_dir'] . ($candidate ? '/talent.sqlite' : '/enquiries.sqlite');
    $db = new PDO('sqlite:' . $file, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec('PRAGMA secure_delete=ON');
    $db->exec('CREATE TABLE IF NOT EXISTS submissions (
        reference TEXT PRIMARY KEY, category TEXT NOT NULL, page TEXT NOT NULL, submitted TEXT NOT NULL,
        details TEXT NOT NULL, document BLOB, extension TEXT, expires INTEGER, notified INTEGER DEFAULT 0)');
    return $db;
}

function recruitment_document(array $upload): array
{
    $file = $upload['tmp_name'] ?? '';
    if (!is_string($file) || ($upload['error'] ?? null) !== UPLOAD_ERR_OK || !is_uploaded_file($file)
        || filesize($file) > CAREER_CV_MAX_BYTES) {
        throw new InvalidArgumentException('Choose a PDF or DOCX up to 5 MB.');
    }
    $ext = strtolower(pathinfo((string)$upload['name'], PATHINFO_EXTENSION));
    if ($ext === 'pdf') {
        career_candidate_pdf($upload);
        $bytes = file_get_contents($file);
        if (preg_match('~/(?:JavaScript|JS|Launch|EmbeddedFile|RichMedia|Encrypt)\b~', $bytes)) {
            throw new InvalidArgumentException('Choose a PDF without active content or password protection.');
        }
    } elseif ($ext === 'docx') {
        $zip = new ZipArchive();
        if ($zip->open($file, ZipArchive::RDONLY) !== true) throw new InvalidArgumentException('Invalid DOCX document.');
        try {
            $total = 0;
            if ($zip->numFiles > 1500) throw new InvalidArgumentException('Document is too complex.');
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $entry = $zip->statIndex($i);
                $total += $entry['size'];
                if ($total > 40 * 1024 * 1024 || !empty($entry['encryption_method'])
                    || preg_match('~(?:^|/)(?:\.\.|embeddings|activeX)(?:/|$)|\.(?:bin|exe|dll|js|vbs)$~i', $entry['name'])) {
                    throw new InvalidArgumentException('Choose a standard DOCX without embedded objects.');
                }
            }
            $types = $zip->getFromName('[Content_Types].xml');
            $xml = $zip->getFromName('word/document.xml');
            if (!$types || !str_contains($types, 'wordprocessingml.document.main+xml') || !$xml
                || str_contains($xml, '<!DOCTYPE') || false === ($document = simplexml_load_string($xml, SimpleXMLElement::class, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING))
                || $document->getName() !== 'document') throw new InvalidArgumentException('Invalid Word document.');
        } finally { $zip->close(); }
        $bytes = file_get_contents($file);
    } else throw new InvalidArgumentException('Choose a PDF or DOCX.');
    return [$ext, $bytes];
}

function recruitment_fields(array $groups, array $post): array
{
    $details = [];
    foreach ($groups as $group) foreach ($group['fields'] as $field) {
        ['name' => $name, 'type' => $type, 'label' => $label] = $field;
        if ($type === 'file') continue;
        if ($type === 'multi') {
            $values = $post[$name] ?? [];
            if (!is_array($values) || count($values) > count($field['options'])) throw new InvalidArgumentException("Check $label.");
            foreach ($values as $value) if (!in_array($value, $field['options'], true)) throw new InvalidArgumentException("Check $label.");
            $details[$label] = implode(', ', array_unique($values));
            continue;
        }
        $value = career_candidate_text($post, $name, $type === 'textarea' ? 3000 : 300, $field['required']);
        if ($value !== '') {
            $valid = match ($type) {
                'email' => filter_var($value, FILTER_VALIDATE_EMAIL),
                'url' => filter_var($value, FILTER_VALIDATE_URL) && in_array(parse_url($value, PHP_URL_SCHEME), ['http','https'], true),
                'select' => in_array($value, $field['options'], true),
                'consent' => $value === 'yes',
                'number','years' => ctype_digit($value) && (int)$value >= ($type === 'years' ? 0 : 1)
                    && (int)$value <= ($type === 'years' ? 100 : 100000),
                default => true,
            };
            if (!$valid) throw new InvalidArgumentException("Check $label.");
        }
        $details[$label] = $value;
    }
    return $details;
}

function recruitment_store(PDO $db, string $reference, string $category, string $page, array $details,
    ?int $expires = null, ?string $ext = null, ?string $bytes = null): void
{
    $query = $db->prepare('INSERT INTO submissions(reference,category,page,submitted,details,expires,extension,document)
        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(reference) DO NOTHING');
    $query->bindValue(1, $reference);
    $query->bindValue(2, $category);
    $query->bindValue(3, $page);
    $query->bindValue(4, gmdate(DATE_ATOM));
    $query->bindValue(5, json_encode($details, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
    $query->bindValue(6, $expires, $expires === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
    $query->bindValue(7, $ext);
    $query->bindValue(8, $bytes, $bytes === null ? PDO::PARAM_NULL : PDO::PARAM_LOB);
    $query->execute();
}

// Serialise deliveries so the request and retry worker cannot send concurrently.
function recruitment_notify(PDO $db, array $settings, string $reference): void
{
    $db->exec('BEGIN IMMEDIATE');
    try {
        $query = $db->prepare('SELECT category,page,submitted,details,extension FROM submissions WHERE reference=? AND notified=0');
        $query->execute([$reference]);
        if ($row = $query->fetch(PDO::FETCH_ASSOC)) {
            $mail = cv_smtp($settings);
            $mail->Subject = str_replace('_', ' ', $row['category']) . ' | CTRL-UP';
            $lines = [$mail->Subject, $row['submitted'], $row['page'], "Reference: $reference"];
            if ($row['category'] !== 'TALENT_NETWORK') {
                foreach (json_decode($row['details'], true) as $key => $value) if ($value !== '') $lines[] = "$key: $value";
            }
            if ($row['extension']) $lines[] = 'Document available in the private submission record.';
            $mail->Body = implode("\n", $lines);
            if (!$mail->send()) throw new RuntimeException('Delivery failed.');
            $db->prepare('UPDATE submissions SET notified=1 WHERE reference=?')->execute([$reference]);
        }
        $db->exec('COMMIT');
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
