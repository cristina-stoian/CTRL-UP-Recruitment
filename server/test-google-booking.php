<?php
declare(strict_types=1);
// No network, credentials or email. Run in CI with PDO SQLite and mbstring.
require __DIR__.'/../public/api/booking-service.php';
define('OPERATIONS_READ',true);
require __DIR__.'/../public/api/admin/records.php';
function check(bool $ok,string $label): void {if (!$ok) throw new RuntimeException('FAIL: '.$label); echo "PASS: $label\n";}
$b=['horizon_days'=>30,'notice_minutes'=>120,'management_key'=>str_repeat('a',64),'calendar_id'=>'test@example.invalid','client_id'=>'fake','client_secret'=>'fake','refresh_token'=>'fake','test_email'=>'visitor@example.invalid'];
$winter=strtotime('2026-12-07T06:00:00Z');
$slots=booking_slots('2026-12-07',$b,$winter,[]);
check(count($slots)===20 && $slots[0]['label']==='10:00' && $slots[19]['label']==='19:30','30-minute weekday slots, 10:00–20:00');
check($slots[0]['start']==='2026-12-07T08:00:00Z','winter UTC conversion');
$summer=strtotime('2027-07-05T05:00:00Z');
check(booking_slots('2027-07-05',$b,$summer,[])[0]['start']==='2027-07-05T07:00:00Z','summer DST conversion');
check(booking_slots('2026-12-12',$b,$winter,[])===[],'weekends unavailable');
check(booking_slots('2027-02-01',$b,$winter,[])===[],'booking horizon');
$filtered=booking_slots('2026-12-07',$b,$winter,[[strtotime('2026-12-07T08:15:00Z'),strtotime('2026-12-07T08:30:00Z')]]);
check(count($filtered)===19 && $filtered[0]['label']==='10:30','overlap excludes busy slot but adjacent slot remains');
check(booking_slots('2026-12-07',$b,$winter+60,[])[0]['label']==='10:30','minimum notice');
check(booking_manage_token($b,str_repeat('1',64))!==booking_manage_token($b,str_repeat('2',64)),'management tokens scoped to booking');
try {booking_start('2026-02-30T08:00:00Z');check(false,'invalid date rejected');} catch(BookingProblem $e) {check($e->status===422,'invalid date rejected');}
$events=[];$calls=['create'=>0,'move'=>0,'cancel'=>0];$lostResponse=false;
$mock=function($url,$method,$raw,$headers) use(&$events,&$calls,&$lostResponse,$b) {
    if ($url==='https://oauth2.googleapis.com/token') {parse_str($raw,$body);check($body['grant_type']==='refresh_token','OAuth refresh request');return [200,['access_token'=>'mock']];}
    check(in_array('Authorization: Bearer mock',$headers,true),'Calendar request uses access token');
    $body=$raw===null?[]:json_decode($raw,true);
    if (str_ends_with($url,'/freeBusy')) {return [200,['calendars'=>[$b['calendar_id']=>['busy'=>array_map(fn($e)=>['start'=>$e['start']['dateTime'],'end'=>$e['end']['dateTime']],array_values($events))]]]];}
    $path=parse_url($url,PHP_URL_PATH);$id=basename($path);
    if ($method==='POST') { $calls['create']++;check(str_contains($url,'conferenceDataVersion=1')&&str_contains($url,'sendUpdates=all'),'Meet and Google invitations requested');$body['hangoutLink']='https://meet.google.com/abc-defg-hij';$events[$body['id']]=$body;if($lostResponse){$lostResponse=false;throw new RuntimeException('Simulated lost response');}return [200,$body]; }
    if ($method==='GET') return isset($events[$id])?[200,$events[$id]]:[404,[]];
    if ($method==='PATCH') { $calls['move']++;$events[$id]=array_replace($events[$id],$body);return [200,$events[$id]]; }
    if ($method==='DELETE') { $calls['cancel']++;unset($events[$id]);return [204,[]]; }
    throw new RuntimeException('Unexpected mock request');
};
$g=new BookingGoogle($b,$mock);check($g->busy('2026-12-07')===[],'FreeBusy empty response parsed');
if (!in_array('sqlite',PDO::getAvailableDrivers(),true)||!extension_loaded('mbstring')) {
    if (in_array('--allow-missing-extensions',$argv,true)) {echo "SKIP: SQLite/mbstring integration tests; extensions not installed.\n";exit(0);}
    throw new RuntimeException('SQLite and mbstring required for integration tests.');
}
$dir=sys_get_temp_dir().'/ctrlup-booking-test-'.bin2hex(random_bytes(8));mkdir($dir,0700);
try {
    $store=$dir.'/recruitment/booking-google';
    mkdir($store,0700,true);
    putenv('CTRLUP_CANDIDATE_DATA_DIR');
    $overview=static fn()=>operationsRecords(['data_dir'=>$dir],[
        'from'=>'','to'=>'','category'=>'BOOKING','search'=>'','page'=>1,'ascending'=>false
    ],time());
    $s=['data_dir'=>$store,'google_booking'=>$b,'enquiry_retention_days'=>365];$db=booking_db($s);
    $days=booking_days($b,time());$slots=booking_available($db,$g,$b,$days[1]);
    check(count($slots)>=3,'available staging slots');
    $i=['requestKey'=>str_repeat('1',64),'start'=>$slots[0]['start'],'name'=>'Test Visitor','email'=>$b['test_email'],'company'=>'Test company','topic'=>'Test','action'=>'create'];
    $lostResponse=true;try {booking_create($db,$g,$s,$i);check(false,'lost response');}catch(RuntimeException $e){check($e->getMessage()==='Simulated lost response','lost Google response retained for retry');}
    $r=booking_create($db,$g,$s,$i);check($r['state']==='confirmed'&&$calls['create']===1,'idempotent recovery from lost create response');
    $again=booking_create($db,$g,$s,$i);check($r===$again&&$calls['create']===1,'repeat create does not duplicate event');
    try {booking_create($db,$g,$s,array_replace($i,['requestKey'=>str_repeat('2',64)]));check(false,'duplicate booking rejected');}catch(BookingProblem $e){check($e->status===409,'duplicate slot rejected');}
    try {booking_manage($db,$g,$s,['action'=>'status','id'=>$r['id'],'token'=>str_repeat('0',64)]);check(false,'invalid management token');}catch(BookingProblem $e){check($e->status===404,'invalid management token rejected');}
    $initial=$overview();
    check($initial['count']===1 && $initial['meetings'][0]['time']===strtotime($r['start']),'Operations shows one meeting after retry');
    check(!str_contains(json_encode($initial),'meet.google') && !str_contains(json_encode($initial),$r['token']),'No meeting link or management token');
    $auth=['id'=>$r['id'],'token'=>$r['token']];$new=booking_manage($db,$g,$s,$auth+['action'=>'reschedule','start'=>$slots[2]['start']]);
    check($new['id']===$r['id']&&$new['start']===$slots[2]['start']&&$calls['move']===1,'reschedule preserves Google event identity');
    $moved=$overview();
    check($moved['count']===1 && $moved['meetings'][0]['time']===strtotime($new['start']),'Operations follows reschedule');
    $cancel=booking_manage($db,$g,$s,$auth+['action'=>'cancel']);check($cancel['state']==='cancelled'&&$calls['cancel']===1,'cancel releases booking');
    booking_manage($db,$g,$s,$auth+['action'=>'cancel']);check($calls['cancel']===1,'repeat cancellation does not duplicate operation');
    $cancelled=$overview();
    check($cancelled['count']===1 && !$cancelled['meetings'] && $cancelled['rows'][0]['details']['state']==='cancelled','Cancelled booking only in history');
    $db->exec('UPDATE bookings SET expires=1');
    check($overview()['count']===0,'Expired bookings excluded');
} finally {
    unset($db);
    foreach(glob($store.'/*')?:[] as $f) unlink($f);
    rmdir($store);rmdir(dirname($store));rmdir($dir);
}
