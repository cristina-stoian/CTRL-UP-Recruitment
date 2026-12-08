<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/candidate-registration.php';

career_http_headers();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    career_reply(405, ['ok' => false, 'error' => 'Method not allowed.']);
}

try {
    $settings = career_registration_settings();
    $listings = career_jooble_settings();
    if ($settings === null || $listings === null) {
        career_reply(503, ['ok' => false, 'error' => 'Candidate registration is currently unavailable.']);
    }
    if (!in_array($_SERVER['HTTP_ORIGIN'] ?? '', $settings['origins'], true)) {
        career_reply(403, ['ok' => false, 'error' => 'Submit the form from the CTRL-UP website.']);
    }
    if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data;')) {
        career_reply(415, ['ok' => false, 'error' => 'Use the registration form to submit your profile and CV.']);
    }
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > CAREER_CV_MAX_BYTES + 65536) {
        career_reply(413, ['ok' => false, 'error' => 'Your CV must be 5 MB or smaller.']);
    }
    if (($_POST['website'] ?? '') !== '') {
        career_reply(400, ['ok' => false, 'error' => 'Invalid registration request.']);
    }

    $category = $_POST['selectedOpportunityCategory'] ?? null;
    $id = $_POST['selectedOpportunityId'] ?? null;
    $link = $_POST['selectedOpportunityUrl'] ?? null;
    if (!is_string($category) || !array_key_exists($category, career_categories()) || !is_string($id) || !is_string($link)) {
        career_reply(400, ['ok' => false, 'error' => 'Choose an opportunity from the Career Gallery.']);
    }
    $now = time();
    $cache = career_cache($listings['directory'], $listings['ttl'], $now);
    $job = null;
    foreach ($cache['categories'][$category]['jobs'] ?? [] as $cachedJob) {
        if ($cachedJob['id'] === $id && $cachedJob['link'] === $link) {
            $job = $cachedJob;
            break;
        }
    }
    if ($job === null) {
        career_reply(409, ['ok' => false, 'error' => 'This listing has changed. Reopen it from the Career Gallery.']);
    }
    $profile = career_candidate_profile($_POST, $job, $settings, $now);
    if (!cv_quota($settings, 'career-registration', 5, 80)) {
        career_reply(429, ['ok' => false, 'error' => 'The registration limit has been reached. Please try again tomorrow.']);
    }
    $cv = career_candidate_pdf($_FILES['cv'] ?? null);
    $reference = career_store_registration($settings['data_dir'], $profile, $cv);
    career_reply(201, ['ok' => true, 'reference' => $reference]);
} catch (InvalidArgumentException $error) {
    career_reply($error->getCode() === 413 ? 413 : 400, ['ok' => false, 'error' => $error->getMessage()]);
} catch (Throwable) {
    career_reply(503, ['ok' => false, 'error' => 'We could not confirm that your registration was received. Please try again later.']);
}
