<?php
declare(strict_types=1);

require_once __DIR__ . '/cv-sharing.php';

const CAREER_REFRESH_SECONDS = 14400;
const CAREER_DAILY_BUDGET = 80;

function career_categories(): array
{
    return [
        'software-engineering' => ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Integration Engineer'],
        'networking' => ['Network Engineer', 'Network Architect', 'Infrastructure Engineer', 'Systems Engineer', 'Network Security Engineer'],
        'cloud-security' => ['Cloud Engineer', 'DevOps Engineer', 'Cybersecurity Engineer', 'Cloud Architect', 'Security Analyst'],
        'project-management' => ['IT Project Manager', 'Program Manager', 'Scrum Master', 'Agile Delivery Manager'],
        'business-product' => ['Business Analyst', 'Product Owner', 'Product Manager', 'Solution Designer'],
        'technical-leadership' => ['Technical Delivery Manager', 'Engineering Manager', 'Technical Lead', 'IT Operations Manager'],
    ];
}

function career_http_headers(): void
{
    ini_set('display_errors', '0');
    ini_set('zend.exception_ignore_args', '1');
    umask(0077);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
}

function career_reply(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function career_private_directory(string $path): string
{
    if (!str_starts_with($path, DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('An absolute private storage path is required.');
    }
    $directory = cv_data_directory($path);
    $mode = @fileperms($directory);
    if ($mode === false || ($mode & 0077) !== 0) {
        throw new RuntimeException('Storage permissions must restrict access to the owner.');
    }
    return $directory;
}

function career_jooble_settings(): ?array
{
    $config = cv_config() ?? [];
    $key = trim((string) (getenv('JOOBLE_API_KEY') ?: ($config['jooble_api_key'] ?? '')));
    $ttl = getenv('JOOBLE_CACHE_TTL_SECONDS');
    $permittedTtl = filter_var(
        $ttl === false || $ttl === '' ? ($config['jooble_cache_ttl_seconds'] ?? '') : $ttl,
        FILTER_VALIDATE_INT
    );
    if ($key === '' || $permittedTtl === false || $permittedTtl < 1) {
        return null;
    }
    return [
        'key' => $key,
        'ttl' => min(CAREER_REFRESH_SECONDS, $permittedTtl),
        'directory' => career_private_directory(
            getenv('JOOBLE_CACHE_DIR') ?: ($config['jooble_cache_dir'] ?? dirname(__DIR__, 2) . '/ctrlup-data')
        ),
    ];
}

function career_job_text(mixed $value, int $limit): ?string
{
    if (!is_string($value)) {
        return null;
    }
    $value = html_entity_decode($value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $value = preg_replace('~<(script|style)\b[^>]*>.*?</\1\s*>~is', ' ', $value) ?? '';
    $value = preg_replace('~</?(?:br|p|div|li)\b[^>]*>~i', ' ', $value) ?? '';
    $plain = trim(preg_replace('/[\p{Z}\s]+/u', ' ', strip_tags($value)) ?? '');
    return $plain === '' ? null : mb_substr($plain, 0, $limit, 'UTF-8');
}

function career_job_link(mixed $link): ?string
{
    if (!is_string($link) || strlen($link) > 4000 || !filter_var($link, FILTER_VALIDATE_URL)) {
        return null;
    }
    $parts = parse_url($link);
    return in_array(strtolower($parts['scheme'] ?? ''), ['https', 'http'], true)
        && !empty($parts['host']) && !isset($parts['user']) && !isset($parts['pass']) ? $link : null;
}

function career_normalize_jobs(array $items, string $category): array
{
    $jobs = [];
    foreach (array_slice($items, 0, 24) as $item) {
        if (!is_array($item)) {
            continue;
        }
        $id = $item['id'] ?? null;
        $title = career_job_text($item['title'] ?? null, 220);
        $link = career_job_link($item['link'] ?? null);
        if ((!is_string($id) && !is_int($id)) || !preg_match('/\A-?\d{1,30}\z/', (string) $id) || !$title || !$link) {
            continue;
        }
        $updated = career_job_text($item['updated'] ?? null, 64);
        $jobs[] = [
            'id' => (string) $id,
            'title' => $title,
            'company' => career_job_text($item['company'] ?? null, 160),
            'location' => career_job_text($item['location'] ?? null, 160),
            'salary' => career_job_text($item['salary'] ?? null, 100),
            'snippet' => career_job_text($item['snippet'] ?? null, 500),
            'source' => career_job_text($item['source'] ?? null, 140),
            'link' => $link,
            'updated' => $updated && preg_match('/\A\d{4}-\d{2}-\d{2}T/', $updated) ? $updated : null,
            'category' => $category,
        ];
    }
    return career_pick_jobs([$jobs], 24);
}

/** Take one distinct result per category first, then fill any remaining slots. */
function career_pick_jobs(array $groups, int $limit = 6): array
{
    $jobs = $seenIds = $seenLinks = [];
    $add = static function (array $job) use (&$jobs, &$seenIds, &$seenLinks, $limit): bool {
        if (count($jobs) >= $limit || isset($seenIds[$job['id']]) || isset($seenLinks[$job['link']])) {
            return false;
        }
        $seenIds[$job['id']] = $seenLinks[$job['link']] = true;
        $jobs[] = $job;
        return true;
    };
    foreach ($groups as $group) {
        foreach ($group as $job) {
            if ($add($job)) {
                break;
            }
        }
    }
    foreach ($groups as $group) {
        foreach ($group as $job) {
            $add($job);
        }
    }
    return $jobs;
}

function career_jooble_batch(string $key, array $queries): array
{
    $multi = curl_multi_init();
    $handles = $bodies = $challenges = $results = [];
    try {
        foreach ($queries as $category => $keywords) {
            $handle = curl_init('https://ro.jooble.org/api/' . rawurlencode($key));
            if ($handle === false) {
                continue;
            }
            $bodies[$category] = '';
            curl_setopt_array($handle, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => json_encode(['keywords' => implode(', ', $keywords), 'location' => 'Romania',
                    'page' => 1, 'ResultOnPage' => 18, 'companysearch' => false], JSON_THROW_ON_ERROR),
                CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json'],
                CURLOPT_CONNECTTIMEOUT => 3,
                CURLOPT_TIMEOUT => 7,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_HEADERFUNCTION => static function ($handle, string $header) use (&$challenges, $category): int {
                    if (preg_match('/\Acf-mitigated:\h*challenge\s*\z/i', $header)) {
                        $challenges[$category] = true;
                    }
                    return strlen($header);
                },
                CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$bodies, $category): int {
                    if (strlen($bodies[$category]) + strlen($chunk) > 1024 * 1024) {
                        return 0;
                    }
                    $bodies[$category] .= $chunk;
                    return strlen($chunk);
                },
            ]);
            if (curl_multi_add_handle($multi, $handle) === CURLM_OK) {
                $handles[$category] = $handle;
            }
        }
        do {
            $code = curl_multi_exec($multi, $running);
            if ($running && $code === CURLM_OK && curl_multi_select($multi, .5) === -1) {
                usleep(10000);
            }
        } while ($running && $code === CURLM_OK);

        foreach ($handles as $category => $handle) {
            $status = (int) curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
            $challenged = $challenges[$category] ?? false;
            $body = $status === 200 && !$challenged && !curl_errno($handle)
                ? json_decode($bodies[$category], true, 64, JSON_BIGINT_AS_STRING) : null;
            $results[$category] = ['status' => $status, 'items' => $body['jobs'] ?? null, 'challenged' => $challenged];
        }
        return $results;
    } finally {
        foreach ($handles as $handle) {
            curl_multi_remove_handle($multi, $handle);
        }
    }
}

function career_cache(string $directory, int $ttl, int $now): array
{
    return cv_update_json($directory . '/jooble-listings.json', static function (array &$cache) use ($ttl, $now): array {
        foreach ($cache['categories'] ?? [] as $category => $entry) {
            if (isset($entry['jobs']) && min($entry['expiresAt'], $entry['fetchedAt'] + $ttl) <= $now) {
                unset($cache['categories'][$category]);
            }
        }
        return $cache;
    });
}

function career_reserve_jooble_requests(string $directory, int $requested, int $now): int
{
    return cv_update_json($directory . '/jooble-usage.json', static function (array &$usage) use ($requested, $now): int {
        $day = gmdate('Y-m-d', $now);
        if (($usage['day'] ?? '') !== $day) {
            $usage = ['day' => $day, 'requests' => 0];
        }
        $allowed = min($requested, max(0, CAREER_DAILY_BUDGET - (int) $usage['requests']));
        $usage['requests'] += $allowed;
        return $allowed;
    });
}

function career_utc_reset(int $now): int
{
    return (intdiv($now, 86400) + 1) * 86400;
}

function career_due_categories(array $cache, int $now): array
{
    if (($cache['blockedUntil'] ?? 0) > $now) {
        return [];
    }
    return array_filter(career_categories(), static function (string $category) use ($cache, $now): bool {
        $entry = $cache['categories'][$category] ?? [];
        return !isset($entry['jobs']) && ($entry['retryAt'] ?? 0) <= $now;
    }, ARRAY_FILTER_USE_KEY);
}

function career_refresh_jooble(array $settings, int $now, ?callable $fetch = null): array
{
    $directory = $settings['directory'];
    $ttl = $settings['ttl'];
    $cache = career_cache($directory, $ttl, $now);
    if (!career_due_categories($cache, $now)) {
        return $cache;
    }

    $lock = @fopen($directory . '/jooble-refresh.lock', 'c');
    if ($lock === false) {
        throw new RuntimeException('Refresh lock is unavailable.');
    }
    try {
        if (!flock($lock, LOCK_EX | LOCK_NB)) {
            return [...$cache, 'refreshing' => true];
        }
        $cache = career_cache($directory, $ttl, $now);
        $due = career_due_categories($cache, $now);
        if (!$due) {
            return $cache;
        }
        $allowed = career_reserve_jooble_requests($directory, count($due), $now);
        $queries = array_slice($due, 0, $allowed, true);
        try {
            $response = $queries ? ($fetch ?? 'career_jooble_batch')($settings['key'], $queries) : [];
        } catch (Throwable) {
            $response = [];
        }
        return cv_update_json($directory . '/jooble-listings.json', static function (array &$state) use ($queries, $response, $due, $now, $ttl): array {
            unset($state['blockedUntil'], $state['reason']);
            if (count($queries) < count($due)) {
                $state['blockedUntil'] = career_utc_reset($now);
                $state['reason'] = 'quota';
            }
            foreach ($queries as $category => $_) {
                $entry = $response[$category] ?? [];
                $status = $entry['status'] ?? 0;
                if ($status === 200 && is_array($entry['items'] ?? null)) {
                    $state['categories'][$category] = [
                        'jobs' => career_normalize_jobs($entry['items'], $category),
                        'fetchedAt' => $now,
                        'expiresAt' => $now + $ttl,
                    ];
                    continue;
                }
                if (!empty($entry['challenged'])) {
                    if (!isset($state['blockedUntil'])) {
                        $state['blockedUntil'] = $now + $ttl;
                        $state['reason'] = 'access-restricted';
                    }
                } elseif ($status === 429) {
                    $state['blockedUntil'] = career_utc_reset($now);
                    $state['reason'] = 'quota';
                } elseif ($status === 403 && ($state['reason'] ?? '') !== 'quota') {
                    $state['blockedUntil'] = $now + $ttl;
                    $state['reason'] = 'authentication';
                }
                $previous = $state['categories'][$category] ?? [];
                $retry = ($previous['cycleEndsAt'] ?? 0) > $now;
                $cycleEnd = $retry ? $previous['cycleEndsAt'] : $now + $ttl;
                $state['categories'][$category] = [
                    'cycleEndsAt' => $cycleEnd,
                    'retryAt' => $retry ? $cycleEnd : min($cycleEnd, $now + 900),
                ];
            }
            return $state;
        });
    } finally {
        fclose($lock);
    }
}

function career_jobs_for_category(array $cache, string $selection, int $now, int $ttl): array
{
    $categories = $selection === 'all' ? array_keys(career_categories()) : [$selection];
    $groups = $checked = $expires = [];
    foreach ($categories as $category) {
        $entry = $cache['categories'][$category] ?? [];
        if (!isset($entry['jobs'])) {
            continue;
        }
        $expire = min($entry['expiresAt'], $entry['fetchedAt'] + $ttl);
        if ($expire <= $now) {
            continue;
        }
        $groups[] = $entry['jobs'];
        $checked[] = $entry['fetchedAt'];
        $expires[] = $expire;
    }
    $jobs = career_pick_jobs($groups);
    $complete = count($groups) === count($categories);
    return [
        'status' => $jobs ? ($complete ? 'ready' : 'partial') : ($complete ? 'empty' : (!empty($cache['refreshing']) ? 'refreshing' : 'unavailable')),
        'reason' => ($cache['blockedUntil'] ?? 0) > $now ? ($cache['reason'] ?? null) : null,
        'jobs' => $jobs,
        'fetchedAt' => $checked ? gmdate(DATE_ATOM, min($checked)) : null,
        'expiresAt' => $expires ? gmdate(DATE_ATOM, min($expires)) : null,
    ];
}
