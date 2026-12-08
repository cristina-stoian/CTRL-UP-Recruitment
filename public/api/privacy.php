<?php
declare(strict_types=1);
require __DIR__ . '/career-jobs.php';
career_http_headers();
try {
    $config = cv_config() ?? [];
    career_reply(200,['policy'=>privacy_policy($config),'candidateEnabled'=>privacy_candidate_enabled($config),
        'enquiryDays'=>privacy_enquiry_days($config)]);
} catch (Throwable) { career_reply(503,['policy'=>null,'candidateEnabled'=>false]); }
