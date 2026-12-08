<?php
declare(strict_types=1);

function privacy_terms(): array
{
    static $terms;
    $path = __DIR__ . '/privacy-terms.json';
    if (!is_file($path)) $path = dirname(__DIR__, 2) . '/src/privacy-terms.json';
    return $terms ??= json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
}

function privacy_policy(array $config): ?array
{
    $policy = $config['privacy_policy'] ?? [];
    if (($policy['approved_version'] ?? '') !== privacy_terms()['version']) return null;
    $public = [];
    foreach (['controller','address','hosting','transfers','provider_retention','effective_date'] as $name) {
        $text = $policy[$name] ?? '';
        if (!is_string($text) || trim($text) === '' || preg_match('/REPLACE_WITH|\[confirm/i',$text)) return null;
        $public[$name] = trim($text);
    }
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $public['effective_date'], new DateTimeZone('UTC'));
    if (!$date || $date->format('Y-m-d') !== $public['effective_date'] || $date->getTimestamp() > time()) return null;
    return $public;
}

function privacy_candidate_enabled(array $settings): bool
{
    return ($settings['candidate_privacy_approved'] ?? false) === true && privacy_policy($settings) !== null;
}

function privacy_decision(string $key, bool $accepted, int $now): array
{
    $terms = privacy_terms();
    return ['accepted'=>$accepted, 'at'=>gmdate(DATE_ATOM,$now), 'version'=>$terms['version'], 'wording'=>$terms[$key]];
}

function privacy_enquiry_days(array $settings): int
{
    $days = filter_var($settings['enquiry_retention_days'] ?? 365, FILTER_VALIDATE_INT);
    if (!$days || $days < 1 || $days > 3650) throw new RuntimeException('Invalid enquiry retention.');
    return $days;
}
