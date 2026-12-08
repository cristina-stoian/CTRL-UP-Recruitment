<?php
declare(strict_types=1);
require __DIR__ . '/recruitment.php';
career_http_headers();
umask(0077);
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') career_reply(405, ['error'=>'Use POST.']);
    if (($_SERVER['CONTENT_LENGTH'] ?? 0) > 6 * 1024 * 1024) career_reply(413, ['error'=>'The upload exceeds the size limit.']);
    $settings = recruitment_settings();
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $local = PHP_SAPI === 'cli-server' && in_array($origin,['http://localhost:5173','http://127.0.0.1:5173'],true);
    if ($origin && !$local && !in_array($origin, $settings['allowed_origins'] ?? ['https://ctrl-up.ro','https://www.ctrl-up.ro'], true)) career_reply(403, ['error'=>'Unrecognised origin.']);
    if (!cv_quota($settings,'enquiries',12,300)) career_reply(429,['error'=>'Submission limit reached. Try again tomorrow.']);
    if (($_POST['fax'] ?? '') !== '') career_reply(422,['error'=>'Unable to accept this enquiry.']);
    $schema = json_decode(file_get_contents(dirname(__DIR__) . '/enquiry-fields.json'), true, flags: JSON_THROW_ON_ERROR);
    $category = $_POST['classification'] ?? '';
    $candidate = $category === 'TALENT_NETWORK';
    $ext = $bytes = $expires = null;
    if ($category === 'GENERAL_CONTACT') {
        $page = '/contact.html';
        $type = career_candidate_text($_POST,'type',12,true);
        if (!in_array($type,['company','candidate'],true)) throw new InvalidArgumentException('Choose an enquiry type.');
        $details = ['Enquiry type'=>$type];
        foreach (['Name','Company','email','Role','Message'] as $key) {
            $details[$key] = career_candidate_text($_POST,$key,$key === 'Message' ? 3000 : 300,
                in_array($key,['Name','email','Message'],true) || ($type === 'company' && $key === 'Company'));
        }
        if (!filter_var($details['email'], FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('Check your email address.');
    } else {
        $route = array_search($category,array_map(fn($form) => $form['classification'],$schema),true);
        if ($route === false) throw new InvalidArgumentException('Unknown form.');
        $page = "/$route.html";
        $details = recruitment_fields($schema[$route]['groups'], $_POST);
        if ($candidate) $expires = strtotime('+' . $details['Keep my profile for'],time());
    }
    $candidateRecord = $candidate || ($details['Enquiry type'] ?? '') === 'candidate';
    if ($candidateRecord && !privacy_candidate_enabled($settings)) career_reply(503, ['error'=>'Candidate submissions are currently unavailable.']);
    if ($candidate) {
        if (($_POST['privacyVersion'] ?? '') !== privacy_terms()['version']) throw new InvalidArgumentException('Reload the form to review the current Privacy Policy.');
        foreach ($schema[$route]['groups'] as $group) foreach ($group['fields'] as $field) {
            if ($field['type'] === 'consent') $details['Participation consent'] = [
                'accepted'=>true,'wording'=>$field['label'],'version'=>privacy_terms()['version'],'at'=>gmdate(DATE_ATOM)];
        }
    }
    $expires ??= time() + privacy_enquiry_days($settings) * 86400;
    if ($_FILES && !in_array($category,['TALENT_NETWORK','HIRING_REQUEST'],true)) throw new InvalidArgumentException('Unexpected attachment.');
    if (array_diff(array_keys($_FILES), ['document'])) throw new InvalidArgumentException('Unexpected attachment.');
    if (isset($_FILES['document']) && $_FILES['document']['error'] !== UPLOAD_ERR_NO_FILE) {
        [$ext,$bytes] = recruitment_document($_FILES['document']);
    }
    $db = recruitment_db($settings,$candidateRecord);
    $reference = bin2hex(random_bytes(12));
    recruitment_store($db,$reference,$category,$page,$details,$expires,$ext,$bytes);
    try { recruitment_notify($db,$settings,$reference); }
    catch (Throwable) { error_log('CTRL-UP recruitment notification pending.'); }
    career_reply(201,['reference'=>$reference]);
} catch (InvalidArgumentException $e) {
    career_reply(422,['error'=>$e->getMessage()]);
} catch (Throwable) {
    career_reply(503,['error'=>'The submission service is currently unavailable. Please try again later.']);
}
