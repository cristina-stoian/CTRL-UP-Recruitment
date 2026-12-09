<?php
declare(strict_types=1);
require __DIR__ . '/booking-service.php';
career_http_headers();
header('Referrer-Policy: no-referrer');
try {
    // Check deployment origin before enabling the staging-only integration.
    if (strtolower($_SERVER['HTTP_HOST']??'')!=='staging.ctrl-up.ro') throw new BookingProblem(503,'Online scheduling is currently unavailable.');
    $s=booking_settings(); $b=$s['google_booking'];
    $method=$_SERVER['REQUEST_METHOD']??'';
    $origin=$_SERVER['HTTP_ORIGIN']??'';
    if ($origin!=='' && $origin!==BOOKING_ORIGIN) throw new BookingProblem(403,'Invalid origin.');
    if ($method==='GET') {
        if (!cv_quota($s,'booking-read',240,2000)) throw new BookingProblem(429,'Try again later.');
        if (!isset($_GET['day'])) career_reply(200,['days'=>booking_days($b,time()),'timezone'=>BOOKING_TZ,'duration'=>30]);
        if (!is_string($_GET['day'])) throw new BookingProblem(422,'Invalid date.');
        $slots=booking_available(booking_db($s),new BookingGoogle($b),$b,$_GET['day']);
        career_reply(200,['slots'=>$slots]);
    }
    if ($method!=='POST') throw new BookingProblem(405,'Use GET or POST.');
    if ($origin!==BOOKING_ORIGIN || !str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json')) throw new BookingProblem(403,'Invalid request origin or content type.');
    if (!cv_quota($s,'booking-write',50,200)) throw new BookingProblem(429,'Try again later.');
    $raw=file_get_contents('php://input',false,null,0,8193);
    if ($raw===false || strlen($raw)>8192) throw new BookingProblem(413,'Request too large.');
    $i=json_decode($raw,true);
    if (!is_array($i)||!in_array($i['action']??null,['create','status','cancel','reschedule'],true)) throw new BookingProblem(422,'Invalid request.');
    $result=booking_lock($s,function() use($s,$b,$i) {
        $db=booking_db($s); $g=new BookingGoogle($b);
        return $i['action']==='create'?booking_create($db,$g,$s,$i):booking_manage($db,$g,$s,$i);
    });
    career_reply(200,$result);
} catch (BookingProblem $e) { career_reply($e->status,['error'=>$e->getMessage()]); }
catch (InvalidArgumentException $e) { career_reply(422,['error'=>$e->getMessage()]); }
catch (Throwable) { error_log('CTRL-UP booking operation unavailable; retry or reconcile the private booking record.'); career_reply(503,['error'=>'Scheduling is temporarily unavailable. Retry with the same details or contact CTRL-UP.']); }
