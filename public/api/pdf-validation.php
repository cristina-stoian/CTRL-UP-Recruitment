<?php
declare(strict_types=1);

// Inspect PHP's temporary upload in place. Never log parser output or document strings.
function pdf_inspect_command(string $file, array $options): string
{
    $binary = getenv('CTRLUP_QPDF') ?: 'qpdf';
    if (!function_exists('proc_open')) throw new RuntimeException('PDF validation is unavailable.');
    $process = proc_open([$binary, ...$options, $file], [
        0 => ['file', '/dev/null', 'r'], 1 => ['pipe','w'], 2 => ['pipe','w'],
    ], $pipes);
    if (!is_resource($process)) throw new RuntimeException('PDF validation is unavailable.');
    $output = $errors = '';
    $deadline = microtime(true) + 8;
    try {
        foreach ($pipes as $pipe) stream_set_blocking($pipe, false);
        do {
            $read = array_filter($pipes, static fn($p) => !feof($p));
            $write = $except = null;
            if ($read && stream_select($read, $write, $except, 0, 100000) !== false) {
                foreach ($read as $pipe) {
                    $chunk = fread($pipe, 65536);
                    if ($pipe === $pipes[1]) $output .= $chunk;
                    else $errors .= $chunk;
                }
            }
            if (strlen($output) > 4*1024*1024 || strlen($errors) > 65536 || microtime(true) > $deadline) {
                proc_terminate($process, 9);
                throw new InvalidArgumentException('This PDF is too complex to validate. Please export a simpler copy.');
            }
        } while (!feof($pipes[1]) || !feof($pipes[2]));
    } finally {
        foreach ($pipes as $pipe) fclose($pipe);
        $status = proc_close($process);
    }
    if ($status === 127 || $status === 126) throw new RuntimeException('PDF validator is unavailable.');
    if ($status !== 0) {
        if (stripos($errors, 'invalid password') !== false) throw new InvalidArgumentException('Please upload a PDF without password protection.');
        throw new InvalidArgumentException('The PDF could not be verified. Please export a fresh PDF.');
    }
    return $output;
}

function pdf_validate(string $file, int $maxBytes, ?int $maxPages = null, bool $checkActiveContent = true): void
{
    $size = filesize($file);
    if ($size === false || !is_readable($file) || !class_exists('finfo')) throw new RuntimeException('PDF validation is unavailable.');
    if ($size > $maxBytes) throw new InvalidArgumentException('The PDF exceeds the upload size limit.', 413);
    if (!$size) throw new InvalidArgumentException('The PDF is empty.');
    $header = file_get_contents($file, false, null, 0, 16);
    $tail = file_get_contents($file, false, null, max(0, $size - 2048));
    if (!preg_match('/\A%PDF-\d\.\d[\r\n]/', $header) || !preg_match('/%%EOF[\x00\x09\x0a\x0c\x0d\x20]*\z/', $tail)
        || (new finfo(FILEINFO_MIME_TYPE))->file($file) !== 'application/pdf') {
        throw new InvalidArgumentException('Please upload a complete, valid PDF.');
    }
    $json = pdf_inspect_command($file, ['--json=2','--json-key=pages','--json-key=qpdf','--json-key=encrypt','--json-stream-data=none']);
    $info = json_decode($json, true, 128);
    if (!isset($info['qpdf'][1], $info['encrypt']['encrypted'], $info['pages'])) {
        throw new InvalidArgumentException('This PDF structure is unsupported. Please export a fresh copy.');
    }
    if ($info['encrypt']['encrypted']) throw new InvalidArgumentException('Please upload a PDF without password protection.');
    $pages = count($info['pages']);
    if (!$pages) throw new InvalidArgumentException('The PDF has no pages.');
    if ($maxPages !== null && $pages > $maxPages) throw new InvalidArgumentException("Your CV must be $maxPages pages or fewer.");
    $blocked = ['/JavaScript','/JS','/Launch','/EmbeddedFile','/EmbeddedFiles','/EF','/FileAttachment','/RichMedia','/Encrypt'];
    $inspect = static function (array $nodes) use (&$inspect, $blocked): void {
        foreach ($nodes as $key => $value) {
            if (in_array($key, $blocked, true) || in_array($value, $blocked, true)) {
                error_log('CTRL-UP PDF validation rejected an active-content name.');
                throw new InvalidArgumentException('Please export a PDF without scripts, attachments or active content.');
            }
            if (is_array($value)) $inspect($value);
        }
    };
    if ($checkActiveContent) {
        $inspect($info['qpdf'][1]);
    }
    pdf_inspect_command($file, ['--check']);
}
