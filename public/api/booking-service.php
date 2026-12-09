<?php
declare(strict_types=1);
require_once __DIR__ . '/recruitment.php';

// Staging-only integration. Enable explicitly in the private staging configuration.
const BOOKING_TZ = 'Europe/Bucharest';
const BOOKING_ORIGIN = 'https://staging.ctrl-up.ro';
const BOOKING_DURATION = 1800;
final class BookingProblem extends RuntimeException {
    public function __construct(public int $status, string $message) { parent::__construct($message); }
}
function booking_settings(): array {
    $s = recruitment_settings();
    $b = $s['google_booking'] ?? [];
    if (($b['enabled'] ?? false) !== true || ($b['origin'] ?? '') !== BOOKING_ORIGIN
        || !filter_var($b['test_email'] ?? '', FILTER_VALIDATE_EMAIL)
        || strlen($b['management_key'] ?? '') < 64 || !ctype_xdigit($b['management_key'] ?? '')
        || !is_int($b['horizon_days'] ?? null) || $b['horizon_days'] < 1 || $b['horizon_days'] > 60
        || !is_int($b['notice_minutes'] ?? null) || $b['notice_minutes'] < 0 || $b['notice_minutes'] > 1440) {
        throw new BookingProblem(503, 'Online scheduling is currently unavailable.');
    }
    foreach (['client_id','client_secret','refresh_token','calendar_id'] as $k) {
        if (!is_string($b[$k] ?? null) || trim($b[$k]) === '' || str_contains($b[$k], 'REPLACE_WITH'))
            throw new BookingProblem(503, 'Online scheduling is currently unavailable.');
    }
    if ($b['calendar_id'] === 'primary') throw new RuntimeException('Dedicated staging calendar required.');
    $s['google_booking'] = $b;
    $s['data_dir'] = career_private_directory($s['data_dir'] . '/booking-google');
    return $s;
}
function booking_db(array $s): PDO {
    $db = new PDO('sqlite:' . $s['data_dir'] . '/bookings.sqlite', null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec('PRAGMA secure_delete=ON');
    $db->exec("CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, company TEXT NOT NULL, topic TEXT NOT NULL, start INTEGER NOT NULL, target INTEGER, state TEXT NOT NULL, meet TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 1, mailed_version INTEGER NOT NULL DEFAULT 0, internal_version INTEGER NOT NULL DEFAULT 0, reminder_version INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL, expires INTEGER NOT NULL)");
    return $db;
}
function booking_lock(array $s, callable $fn): mixed {
    $f = fopen($s['data_dir'] . '/booking.lock', 'c');
    if (!$f) throw new RuntimeException('Lock unavailable.');
    try {
        if (!flock($f, LOCK_EX | LOCK_NB)) throw new BookingProblem(503, 'Scheduling is busy. Please retry shortly.');
        return $fn();
    } finally { fclose($f); }
}
function booking_row(PDO $db, string $id): ?array {
    $q=$db->prepare('SELECT * FROM bookings WHERE id=?'); $q->execute([$id]); return $q->fetch() ?: null;
}
function booking_day(string $day): DateTimeImmutable {
    $d=DateTimeImmutable::createFromFormat('!Y-m-d', $day, new DateTimeZone(BOOKING_TZ));
    if (!$d || $d->format('Y-m-d') !== $day) throw new BookingProblem(422,'Choose a valid date.');
    return $d;
}
function booking_days(array $b, int $now): array {
    $today=(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone(BOOKING_TZ))->setTime(0,0);
    $days=[];
    for ($i=0; $i <= $b['horizon_days']; $i++) {
        $day=$today->modify("+$i days");
        if ((int)$day->format('N') <= 5) $days[]=$day->format('Y-m-d');
    }
    return $days;
}
function booking_slots(string $day, array $b, int $now, array $busy): array {
    if (!in_array($day, booking_days($b,$now), true)) return [];
    $d=booking_day($day); $slots=[];
    for ($t=$d->setTime(10,0)->getTimestamp(); $t < $d->setTime(20,0)->getTimestamp(); $t+=BOOKING_DURATION) {
        if ($t < $now+$b['notice_minutes']*60) continue;
        foreach ($busy as [$a,$z]) if ($t < $z && $t+BOOKING_DURATION > $a) continue 2;
        $slots[]=['start'=>gmdate('Y-m-d\TH:i:s\Z',$t),'label'=>(new DateTimeImmutable('@'.$t))->setTimezone(new DateTimeZone(BOOKING_TZ))->format('H:i')];
    }
    return $slots;
}
function booking_start(mixed $value): int {
    if (!is_string($value) || !preg_match('/\A\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z\z/', $value)) throw new BookingProblem(422,'Choose a valid time.');
    $t=strtotime($value);
    if ($t===false || gmdate('Y-m-d\TH:i:s\Z',$t)!==$value) throw new BookingProblem(422,'Choose a valid time.');
    return $t;
}
function booking_google_http(string $url, string $method, ?string $body, array $headers): array {
    $ch=curl_init($url);
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CUSTOMREQUEST=>$method,CURLOPT_HTTPHEADER=>$headers,
        CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>12,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);
    if ($body!==null) curl_setopt($ch,CURLOPT_POSTFIELDS,$body);
    try { $raw=curl_exec($ch); $status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE); }
    finally { curl_close($ch); }
    if ($raw===false || $status===0) throw new RuntimeException('Google transport unavailable.');
    $data=$raw==='' ? [] : json_decode($raw,true);
    if (!is_array($data)) throw new RuntimeException('Invalid Google response.');
    return [$status,$data];
}
final class BookingGoogle {
    private string $access;
    private string $base='https://www.googleapis.com/calendar/v3';
    private string $events;
    private Closure $transport;
    public function __construct(private array $b, ?callable $transport=null) {
        $this->transport=Closure::fromCallable($transport??'booking_google_http');
        [$status,$r]=($this->transport)('https://oauth2.googleapis.com/token','POST',http_build_query([
            'client_id'=>$b['client_id'],'client_secret'=>$b['client_secret'],'refresh_token'=>$b['refresh_token'],'grant_type'=>'refresh_token'], '', '&', PHP_QUERY_RFC3986),['Content-Type: application/x-www-form-urlencoded']);
        if ($status!==200 || !is_string($r['access_token']??null)) throw new RuntimeException('Google authorization unavailable.');
        $this->access=$r['access_token']; $this->events='/calendars/'.rawurlencode($b['calendar_id']).'/events';
    }
    private function call(string $method,string $path,?array $body=null,array $allow=[]): array {
        [$status,$r]=($this->transport)($this->base.$path,$method,$body===null?null:json_encode($body,JSON_THROW_ON_ERROR),['Authorization: Bearer '.$this->access,'Content-Type: application/json']);
        if (($status<200 || $status>=300) && !in_array($status,$allow,true)) throw new RuntimeException('Google Calendar operation failed ('.$status.').');
        return [$status,$r];
    }
    public function busy(string $day): array {
        $d=booking_day($day); $ids=array_values(array_unique(array_merge([$this->b['calendar_id']],$this->b['blocking_calendar_ids']??[])));
        if (count($ids)>10) throw new RuntimeException('Too many calendars.');
        [, $r]=$this->call('POST','/freeBusy',['timeMin'=>$d->format(DATE_ATOM),'timeMax'=>$d->modify('+1 day')->format(DATE_ATOM),'items'=>array_map(fn($id)=>['id'=>$id],$ids)]);
        $busy=[];
        foreach ($ids as $id) {
            $cal=$r['calendars'][$id]??null;
            if (!is_array($cal) || !empty($cal['errors']) || !is_array($cal['busy']??null)) throw new RuntimeException('Calendar availability unavailable.');
            foreach ($cal['busy'] as $v) {
                $a=strtotime($v['start']??''); $z=strtotime($v['end']??'');
                if ($a===false || $z===false || $z<=$a) throw new RuntimeException('Invalid busy interval.');
                $busy[]=[$a,$z];
            }
        }
        return $busy;
    }
    public function get(string $id): ?array {
        [$status,$r]=$this->call('GET',$this->events.'/'.$id,null,[404,410]);
        return in_array($status,[404,410],true)||($r['status']??'')==='cancelled'?null:$r;
    }
    public function create(array $row): array {
        [$status,$r]=$this->call('POST',$this->events.'?conferenceDataVersion=1&sendUpdates=all',[
            'id'=>$row['id'],'summary'=>'CTRL-UP — Introductory Call','description'=>'Introductory call with CTRL-UP.',
            'start'=>['dateTime'=>gmdate(DATE_ATOM,(int)$row['start']),'timeZone'=>BOOKING_TZ],
            'end'=>['dateTime'=>gmdate(DATE_ATOM,(int)$row['start']+BOOKING_DURATION),'timeZone'=>BOOKING_TZ],
            'attendees'=>[['email'=>$row['email']]],'guestsCanInviteOthers'=>false,'guestsCanModify'=>false,'guestsCanSeeOtherGuests'=>false,
            'visibility'=>'private','transparency'=>'opaque','extendedProperties'=>['private'=>['ctrlupBooking'=>$row['id']]],
            'conferenceData'=>['createRequest'=>['requestId'=>$row['id'],'conferenceSolutionKey'=>['type'=>'hangoutsMeet']]]],[409]);
        if ($status===409) return $this->get($row['id'])??throw new RuntimeException('Booking reconciliation required.');
        return $r;
    }
    public function move(string $id,int $t): array {
        [, $r]=$this->call('PATCH',$this->events.'/'.$id.'?conferenceDataVersion=1&sendUpdates=all',[
            'start'=>['dateTime'=>gmdate(DATE_ATOM,$t),'timeZone'=>BOOKING_TZ], 'end'=>['dateTime'=>gmdate(DATE_ATOM,$t+BOOKING_DURATION),'timeZone'=>BOOKING_TZ]]);
        return $r;
    }
    public function cancel(string $id): void {
        $this->call('DELETE',$this->events.'/'.$id.'?sendUpdates=all',null,[404,410]);
    }
}
function booking_local_busy(PDO $db,?string $except=null): array {
    $q=$db->prepare("SELECT start,target FROM bookings WHERE state!='cancelled' AND id!=? AND (start>=? OR target>=?)");
    $q->execute([$except??'',time()-BOOKING_DURATION,time()-BOOKING_DURATION]); $busy=[];
    foreach ($q as $r) foreach ([$r['start'],$r['target']] as $t) if ($t!==null) $busy[]=[(int)$t,(int)$t+BOOKING_DURATION];
    return $busy;
}
function booking_available(PDO $db,BookingGoogle $g,array $b,string $day,?string $except=null): array {
    booking_day($day);
    if (!in_array($day,booking_days($b,time()),true)) return [];
    return booking_slots($day,$b,time(),array_merge($g->busy($day),booking_local_busy($db,$except)));
}
function booking_assert_slot(PDO $db,BookingGoogle $g,array $b,int $t,?string $except=null): void {
    $day=(new DateTimeImmutable('@'.$t))->setTimezone(new DateTimeZone(BOOKING_TZ))->format('Y-m-d');
    if (!in_array(gmdate('Y-m-d\TH:i:s\Z',$t),array_column(booking_available($db,$g,$b,$day,$except),'start'),true)) throw new BookingProblem(409,'This time is no longer available. Choose another time.');
}
function booking_manage_token(array $b,string $id): string {return hash_hmac('sha256','ctrlup-booking-v1:'.$id,$b['management_key']);}
function booking_auth(PDO $db,array $b,array $input): array {
    $id=$input['id']??null; $token=$input['token']??null;
    if (!is_string($id)||!preg_match('/\A[a-f0-9]{64}\z/',$id)||!is_string($token)||!hash_equals(booking_manage_token($b,$id),$token)) throw new BookingProblem(404,'Booking not found.');
    $r=booking_row($db,$id);
    if (!$r || (int)$r['expires']<time()) throw new BookingProblem(404,'Booking not found.');
    return $r;
}
function booking_event_matches(array $e,array $r,int $t): void {
    if (($e['id']??'')!==$r['id'] || ($e['extendedProperties']['private']['ctrlupBooking']??'')!==$r['id']
        || strtotime($e['start']['dateTime']??'')!==$t || strtotime($e['end']['dateTime']??'')!==$t+BOOKING_DURATION)
        throw new RuntimeException('Booking reconciliation required.');
}
function booking_meet(array $event): string {
    $url=$event['hangoutLink']??'';
    return is_string($url)&&preg_match('~\Ahttps://meet\.google\.com/[a-z0-9-]+\z~',$url)?$url:'';
}
function booking_confirm(PDO $db,array $r,array $event,int $t): array {
    booking_event_matches($event,$r,$t);
    $db->prepare("UPDATE bookings SET state='confirmed', start=?, target=NULL, meet=?, updated=? WHERE id=?")->execute([$t,booking_meet($event),time(),$r['id']]);
    return booking_row($db,$r['id']);
}
function booking_view(array $r,array $b,bool $includeToken=false): array {
    $v=['id'=>$r['id'],'state'=>$r['state'],'start'=>gmdate('Y-m-d\TH:i:s\Z',(int)$r['start']),'meet'=>$r['meet'],'timezone'=>BOOKING_TZ];
    if ($r['state']==='moving' && $r['target']!==null) $v['target']=gmdate('Y-m-d\TH:i:s\Z',(int)$r['target']);
    if ($includeToken) $v['token']=booking_manage_token($b,$r['id']);
    return $v;
}
function booking_create(PDO $db,BookingGoogle $g,array $s,array $i): array {
    $b=$s['google_booking']; $key=$i['requestKey']??null;
    if (!is_string($key)||!preg_match('/\A[a-f0-9]{64}\z/',$key)||($i['fax']??'')!=='') throw new BookingProblem(422,'Invalid request.');
    $id=hash('sha256','ctrlup-booking:'.$key); $t=booking_start($i['start']??null);
    $name=career_candidate_text($i,'name',120,true); $email=strtolower(career_candidate_text($i,'email',254,true));
    $company=career_candidate_text($i,'company',160,true); $topic=career_candidate_text($i,'topic',500);
    if (!filter_var($email,FILTER_VALIDATE_EMAIL)||strcasecmp($email,$b['test_email'])!==0) throw new BookingProblem(422,'Use the approved staging test email.');
    $r=booking_row($db,$id);
    if ($r) {
        if (($r['state']==='creating'&&(int)$r['start']!==$t)||$r['name']!==$name||$r['email']!==$email||$r['company']!==$company||$r['topic']!==$topic) throw new BookingProblem(409,'Retry with the original booking details.');
        if ($r['state']!=='creating') return booking_view($r,$b,true);
        if ($e=$g->get($id)) return booking_view(booking_confirm($db,$r,$e,$t),$b,true);
        try { booking_assert_slot($db,$g,$b,$t,$id); }
        catch (BookingProblem $e) { throw new RuntimeException('Pending create requires reconciliation.'); }
    } else {
        booking_assert_slot($db,$g,$b,$t);
        $now=time();
        $db->prepare("INSERT INTO bookings(id,name,email,company,topic,start,state,created,updated,expires) VALUES(?,?,?,?,?,?,'creating',?,?,?)")->execute([$id,$name,$email,$company,$topic,$t,$now,$now,$t+privacy_enquiry_days($s)*86400]);
        $r=booking_row($db,$id);
    }
    // Availability was checked under the same exclusive lock. On uncertain outcomes keep the reservation.
    return booking_view(booking_confirm($db,$r,$g->create($r),$t),$b,true);
}
function booking_manage(PDO $db,BookingGoogle $g,array $s,array $i): array {
    $b=$s['google_booking']; $r=booking_auth($db,$b,$i); $id=$r['id']; $action=$i['action'];
    if ($action==='status') {
        $r=booking_reconcile($db,$g,$r);
        return booking_view($r,$b);
    }
    if ($r['state']==='cancelled') return booking_view($r,$b);
    if ((int)$r['start']<=time() || $r['state']==='creating') throw new BookingProblem(409,'Contact CTRL-UP to change this booking.');
    if ($action==='cancel') {
        if (!in_array($r['state'],['confirmed','cancelling'],true)) throw new BookingProblem(409,'Retry the pending change first.');
        if ($r['state']==='confirmed') $db->prepare("UPDATE bookings SET state='cancelling',version=version+1,updated=? WHERE id=?")->execute([time(),$id]);
        $g->cancel($id);
        $db->prepare("UPDATE bookings SET state='cancelled', target=NULL, meet='',updated=? WHERE id=?")->execute([time(),$id]);
        return booking_view(booking_row($db,$id),$b);
    }
    if ($action!=='reschedule') throw new BookingProblem(422,'Unknown action.');
    $t=booking_start($i['start']??null);
    if ($r['state']==='confirmed') {
        if ($t===(int)$r['start']) return booking_view($r,$b);
        booking_assert_slot($db,$g,$b,$t,$id);
        $db->prepare("UPDATE bookings SET state='moving',target=?,version=version+1,updated=?,expires=? WHERE id=?")->execute([$t,time(),$t+privacy_enquiry_days($s)*86400,$id]);
        $r=booking_row($db,$id);
    } elseif ($r['state']!=='moving'||(int)$r['target']!==$t) throw new BookingProblem(409,'Retry the pending change first.');
    $e=$g->get($id);
    if (!$e) throw new RuntimeException('Booking reconciliation required.');
    if (strtotime($e['start']['dateTime']??'')!==$t) {
        booking_event_matches($e,$r,(int)$r['start']);
        try { booking_assert_slot($db,$g,$b,$t,$id); }
        catch (BookingProblem $e) { throw new RuntimeException('Pending move requires reconciliation.'); }
        $e=$g->move($id,$t);
    }
    return booking_view(booking_confirm($db,$r,$e,$t),$b);
}

// Recover known successful provider mutations without creating another event. Never release an ambiguous reservation automatically.
function booking_reconcile(PDO $db,BookingGoogle $g,array $r): array {
    if ($r['state']==='cancelled' || ($r['state']==='confirmed' && $r['meet']!=='')) return $r;
    $e=$g->get($r['id']);
    if ($r['state']==='cancelling' && !$e) {
        $db->prepare("UPDATE bookings SET state='cancelled', target=NULL, meet='',updated=? WHERE id=?")->execute([time(),$r['id']]);
        return booking_row($db,$r['id']);
    }
    if (!$e) return $r;
    if ($r['state']==='moving') {
        if (strtotime($e['start']['dateTime']??'')===(int)$r['target']) return booking_confirm($db,$r,$e,(int)$r['target']);
        return $r;
    }
    if (in_array($r['state'],['creating','confirmed'],true)) return booking_confirm($db,$r,$e,(int)$r['start']);
    return $r;
}
