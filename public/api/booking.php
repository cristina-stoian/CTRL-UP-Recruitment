<?php
declare(strict_types=1);
require __DIR__ . '/recruitment.php';
career_http_headers();
umask(0077);
try {
    $settings = cv_config() ?? [];
    $event = $settings['cal_event_path'] ?? '';
    $secret = $settings['cal_webhook_secret'] ?? '';
    $ready = preg_match('~\A(?:team/)?[a-z0-9_-]+/[a-z0-9_-]+\z~i', $event)
        && strlen($secret) >= 32 && !str_contains($secret, 'REPLACE_WITH');
    if (!$ready) career_reply(503, ['error'=>'Scheduling is unavailable.']);
    if ($_SERVER['REQUEST_METHOD'] === 'GET') career_reply(200,['url'=>'https://cal.com/' . $event,
        'googleCalendar'=>($settings['booking_google_calendar'] ?? false) === true,
        'googleMeet'=>($settings['booking_google_meet'] ?? false) === true,
        'hostingerEmail'=>($settings['booking_hostinger_email'] ?? false) === true,
        'embedUrl'=>'https://app.cal.com/' . $event . '/embed?embed=&layout=month_view&useSlotsViewOnSmallScreen=true&embedType=inline']);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') career_reply(405,[]);
    $body = file_get_contents('php://input',false,null,0,131073);
    if (strlen($body) > 131072 || !hash_equals(hash_hmac('sha256',$body,$secret),$_SERVER['HTTP_X_CAL_SIGNATURE_256'] ?? '')) career_reply(403,[]);
    $message = json_decode($body,true);
    $eventName = $message['triggerEvent'] ?? '';
    if (!in_array($eventName,['BOOKING_CREATED','BOOKING_RESCHEDULED','BOOKING_CANCELLED'],true)) career_reply(200,['ignored'=>true]);
    $booking = $message['payload'] ?? [];
    if (!is_string($booking['uid'] ?? null) || empty($booking['uid']) || empty($booking['startTime'])) career_reply(422,[]);
    $settings = recruitment_settings();
    $db = recruitment_db($settings,false);
    $reference = substr(hash('sha256',implode('|',[$booking['uid'],$eventName,$booking['startTime']])),0,24);
    $attendee = $booking['attendees'][0] ?? [];
    $details = ['Event'=>$eventName,'Booking'=>$booking['uid'],'Start'=>$booking['startTime'],'End'=>$booking['endTime'] ?? '',
        'Name'=>$attendee['name'] ?? '', 'Email'=>$attendee['email'] ?? '',
        'Company'=>$booking['responses']['company']['value'] ?? '', 'Topic'=>$booking['responses']['topic']['value'] ?? ''];
    recruitment_store($db,$reference,'INTRODUCTORY_CALL','/book-a-call.html',$details,time() + privacy_enquiry_days($settings) * 86400);
    recruitment_notify($db,$settings,$reference);
    career_reply(200,['received'=>true]);
} catch (Throwable) { career_reply(503,['error'=>'Scheduling is currently unavailable.']); }
