<?php
declare(strict_types=1);

// The built-in development server reads local secrets outside its document root.
if (PHP_SAPI === 'cli-server') {
    $path = dirname(__DIR__) . '/ctrlup-data/jooble-env.local';
    $local = is_readable($path) ? parse_ini_file($path, false, INI_SCANNER_RAW) : [];
    foreach (['JOOBLE_API_KEY', 'JOOBLE_CACHE_TTL_SECONDS'] as $name) {
        $value = $local[$name] ?? ($name === 'JOOBLE_CACHE_TTL_SECONDS' ? '14400' : '');
        if (getenv($name) === false && $value !== '') {
            putenv($name . '=' . $value);
        }
    }
}
