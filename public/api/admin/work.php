<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }
require_once __DIR__.'/work-schema.php';

const WORK_OPTIONS=[
    'task'=>['To Do','In Progress','Blocked','Completed'],
    'priority'=>['Low','Medium','High','Urgent'],
    'type'=>['Initial Screening','Technical Interview','Hiring Manager Interview','Client Interview','Final Interview'],
    'interview'=>['Scheduled','Completed','Rescheduled','Cancelled','No Show'],
    'meeting'=>['Scheduled','Completed','Rescheduled','Cancelled'],
    'category'=>['Candidate CV','Job Description','Interview Assessment','Client Proposal','Recruitment Agreement','Internal Template','Other'],
    'availability'=>['Metadata only','Synthetic test record','Unavailable']
];
const WORK_LINKS=['candidate','application','job','company','contact','opportunity','interview'];
const WORK_FEEDBACK=['feedback','technical','experience','communication','alignment','strengths','development','recommendation'];

function workDate(int $time,string $zone='Europe/Bucharest'): string {
    return (new DateTimeImmutable('@'.$time))->setTimezone(new DateTimeZone($zone))->format('Y-m-d H:i');
}
function workStart(string $local,string $zone): int {
    atsCheck(in_array($zone,DateTimeZone::listIdentifiers(),true),'INVALID_TIME');
    $tz=new DateTimeZone($zone);
    $parsed=DateTimeImmutable::createFromFormat('!Y-m-d H:i',$local,$tz);
    atsCheck($parsed && $parsed->format('Y-m-d H:i')===$local,'INVALID_TIME');
    $t=$parsed->getTimestamp();
    // Reject ambiguous fall-back times. UTC is available for either occurrence.
    foreach ($tz->getTransitions($t-86400,$t+86400) as $transition) {
        $other=$t+$parsed->getOffset()-$transition['offset'];
        atsCheck($other===$t || workDate($other,$zone)!==$local,'INVALID_TIME');
    }
    return $t;
}

function workTargets(array $ats,array $crm): array {
    $targets=[];
    foreach ($ats['candidates'] as $r) {
        if ($r['archived']) continue;
        $targets['candidate:'.$r['id']]=['name'=>$r['name'] ?: 'Candidate '.substr($r['id'],0,8),
            'expires'=>$r['expires'],'cv'=>$r['cv']];
    }
    foreach ($ats['jobs'] as $r) {
        if (!$r['archived']) $targets['job:'.$r['id']]=['name'=>$r['title'].' · '.$r['company']];
    }
    foreach ($ats['applications'] as $r) {
        $person=$targets['candidate:'.$r['candidate']] ?? null;
        $job=$targets['job:'.$r['job']] ?? null;
        if ($person && $job) $targets['application:'.$r['id']]=[
            'name'=>$person['name'].' · '.$job['name'].' · '.substr($r['id'],0,8),
            'candidate'=>$r['candidate'],'job'=>$r['job'],'expires'=>$person['expires']
        ];
    }
    foreach (['company','contact','opportunity'] as $kind) foreach ($crm[$kind] as $r) {
        if ($r['archived'] ?? $crm['company'][$r['company']]['archived']) continue;
        $targets[$kind.':'.$r['id']]=['name'=>$r['name'].($kind==='company'?'':' · '.$crm['company'][$r['company']]['name']),
            'expires'=>$r['expires'] ?? null,'optOut'=>$r['optOut'] ?? $crm['contact'][$r['contact'] ?? '']['optOut'] ?? false];
    }
    return $targets;
}

function workRecords(array &$targets): array {
    $records=[];
    $sql=<<<'SQL'
SELECT r.*,u.email AS author,t.assignee,t.category AS taskCategory,t.due,t.priority,t.status AS taskStatus,t.completed,
       e.start,e.zone,e.duration,e.status AS eventStatus,i.type,d.category AS docCategory,d.version,d.availability,d.uploader
FROM work_records r JOIN users u ON u.id=r.creator
LEFT JOIN work_tasks t ON r.id=t.id LEFT JOIN work_events e ON r.id=e.id
LEFT JOIN work_interviews i ON r.id=i.id LEFT JOIN work_documents d ON r.id=d.id
ORDER BY r.kind='interview' DESC,r.created DESC
SQL;
    foreach (atsRows($sql) as $r) {
        $key='';
        foreach (WORK_LINKS as $field) {
            if ($r[$field]) $key=$field.':'.$r[$field];
            unset($r[$field]);
        }
        if ($key!=='' && !isset($targets[$key])) continue;
        $r['link']=$key;
        $r['expires']=min($r['expires'],$targets[$key]['expires'] ?? PHP_INT_MAX);
        $r['status']=$r['taskStatus'] ?? $r['eventStatus'] ?? $r['availability'];
        $r['category']=$r['taskCategory'] ?? $r['docCategory'];
        unset($r['taskStatus'],$r['eventStatus'],$r['taskCategory'],$r['docCategory']);
        if ($r['start']!==null) {
            $r['local']=workDate($r['start'],$r['zone']);
            $r['calendar']=workDate((int)$r['start']);
        }
        if ($r['kind']==='interview') $targets['interview:'.$r['id']]=[
            'name'=>$targets[$key]['name'].' · '.$r['type'].' · '.$r['local'],'expires'=>$r['expires']];
        $records[$r['id']]=$r;
    }
    return $records;
}

function workDetail(array $r): array {
    $id=$r['id'];
    $r['history']=query('SELECT h.at,h.change,h.status,h.start,h.zone,u.email AS actor FROM work_history h
        JOIN users u ON h.actor=u.id WHERE record=? ORDER BY seq DESC',[$id])->fetchAll(PDO::FETCH_ASSOC);
    if ($r['kind']==='task') $r['description']=query('SELECT description FROM work_tasks WHERE id=?',[$id])->fetchColumn();
    if ($r['start']!==null) $r['location']=query('SELECT location FROM work_events WHERE id=?',[$id])->fetchColumn();
    if ($r['kind']==='interview') {
        $r+=query('SELECT stage,interviewer,preparation,nextAction FROM work_interviews WHERE id=?',[$id])->fetch(PDO::FETCH_ASSOC);
        $json=query('SELECT feedback FROM work_feedback WHERE interview=?',[$id])->fetchColumn();
        if ($json) $r+=json_decode($json,true,512,JSON_THROW_ON_ERROR);
    }
    return $r;
}

function workSave(array $p,array $records,array $targets,array $users): string {
    global $u,$now,$c;
    $id=atsText($p,'id');
    $old=null;
    if ($id!=='') {
        $old=$records[$id] ?? null;
        atsCheck((bool)$old,'NOT_AVAILABLE');
        atsCheck(($p['revision'] ?? null)===$old['revision'],'STALE');
    } else $id=bin2hex(random_bytes(12));
    $d=$p['fields'] ?? null;
    atsCheck(is_array($d),'INVALID_FIELDS');
    $kind=atsText($p,'kind');
    atsCheck(in_array($kind,['task','interview','meeting','document'],true) && (!$old || $old['kind']===$kind));
    $link=atsText($d,'link');
    atsCheck(!$old || $old['link']===$link,'INVALID_LINK');
    $target=$targets[$link] ?? null;
    atsCheck($link==='' || $target!==null,'INVALID_LINK');
    [$field,$ref]=array_pad(explode(':',$link,2),2,null);
    atsCheck($link==='' || in_array($field,WORK_LINKS,true),'INVALID_LINK');
    $title=atsText($d,'title');
    $status=atsText($d,'status');
    $category=atsText($d,'category');
    $cutoff=$target['expires'] ?? PHP_INT_MAX;
    $expiry=$old['expires'] ?? min($cutoff,$now+privacy_enquiry_days($c)*86400);
    $start=$zone=null;
    $change=$old?'Edited':'Created';
    $revision=($old['revision'] ?? 0)+1;
    if ($kind==='document') {
        // Metadata only. File inputs, payloads, locators and external URLs are not accepted.
        atsCheck(!array_diff(array_keys($d),['link','title','category','version','retainThrough','availability']),'METADATA_ONLY');
        $version=atsText($d,'version',60);
        $status=atsText($d,'availability');
        $date=atsText($d,'retainThrough');
        atsCheck(atsDate($date) && $version!=='' && !preg_match('~[/\\\\]|[\r\n]~',$version.$title));
        atsCheck(in_array($status,WORK_OPTIONS['availability'],true) && in_array($category,WORK_OPTIONS['category'],true));
        atsCheck(match($category) {
            'Candidate CV'=>$field==='candidate','Interview Assessment'=>$field==='interview',
            'Job Description'=>$field==='job','Client Proposal','Recruitment Agreement'=>$field==='company',
            'Internal Template'=>true, default=>$link!==''
        },'INVALID_LINK');
        $expiry=strtotime($date.' UTC')+86400;
        atsCheck(!$old || $expiry<=$old['expires'],'RETENTION');
        $expiry=min($expiry,$cutoff);
    } else atsCheck(in_array($status,WORK_OPTIONS[$kind],true));
    if ($kind==='meeting' || $kind==='interview') {
        $zone=atsText($d,'zone');
        $start=workStart(atsText($d,'local'),$zone);
        $duration=filter_var($d['duration'] ?? null,FILTER_VALIDATE_INT);
        atsCheck($duration>=1 && $duration<=1440);
        $location=atsText($d,'location',1000);
        if (str_contains($location,'://')) atsCheck(str_starts_with($location,'https://') &&
            filter_var($location,FILTER_VALIDATE_URL)!==false && parse_url($location,PHP_URL_USER)===null);
        if ($kind==='interview') {
            atsCheck($field==='application','INVALID_LINK');
            $type=atsText($d,'type');
            atsCheck(in_array($type,WORK_OPTIONS['type'],true));
            $title=$type;
        } else {
            atsCheck(in_array($field,['company','contact','opportunity'],true),'INVALID_LINK');
            atsCheck(empty($target['optOut']) || $status==='Cancelled','OPT_OUT');
        }
        if ($old && $old['start']!==$start) {
            atsCheck(in_array($status,['Scheduled','Rescheduled'],true),'INVALID_TIME');
            $status='Rescheduled';
            $change='Rescheduled';
        }
        if ($status==='Cancelled') $change='Cancelled';
        atsCheck($start+$duration*60<=$expiry,'RETENTION');
    }
    atsCheck($title!=='' && $expiry>$now);
    if ($old) {
        query('UPDATE work_records SET title=?,revision=?,expires=? WHERE id=?',[$title,$revision,$expiry,$id]);
    } else {
        $col=$link!==''?",$field":'';
        $slot=$link!==''?',?':'';
        $params=[$id,$kind,$title,$now,$u['id'],$expiry];
        if ($link!=='') $params[]=$ref;
        query("INSERT INTO work_records(id,kind,title,created,creator,expires$col) VALUES(?,?,?,?,?,?$slot)",$params);
    }
    if ($kind==='task') {
        $priority=atsText($d,'priority');
        $assignee=(string)($d['assignee'] ?? '');
        $due=atsText($d,'due');
        atsCheck(isset($users[$assignee]) && $category!=='' && atsDate($due) && in_array($priority,WORK_OPTIONS['priority'],true));
        atsCheck(strtotime($due.' UTC')<$expiry,'RETENTION');
        $completed=$status==='Completed'?($old['completed'] ?? $now):null;
        $args=[atsText($d,'description',4000),$category,$priority,$assignee,$due,$status,$completed,$id];
        query($old?'UPDATE work_tasks SET description=?,category=?,priority=?,assignee=?,due=?,status=?,completed=? WHERE id=?':
            'INSERT INTO work_tasks(description,category,priority,assignee,due,status,completed,id) VALUES(?,?,?,?,?,?,?,?)',$args);
    } elseif ($kind==='document') {
        $uploader=$old['uploader'] ?? ($status==='Synthetic test record'?$u['id']:null);
        query($old?'UPDATE work_documents SET category=?,version=?,availability=?,uploader=? WHERE id=?':
            'INSERT INTO work_documents(category,version,availability,uploader,id) VALUES(?,?,?,?,?)',[$category,$version,$status,$uploader,$id]);
    } else {
        query($old?'UPDATE work_events SET start=?,zone=?,duration=?,location=?,status=? WHERE id=?':
            'INSERT INTO work_events(start,zone,duration,location,status,id) VALUES(?,?,?,?,?,?)',[$start,$zone,$duration,$location,$status,$id]);
        if ($kind==='interview') {
            $interviewer=atsText($d,'interviewer');
            atsCheck($interviewer!=='');
            query($old?'UPDATE work_interviews SET type=?,stage=?,interviewer=?,preparation=?,nextAction=? WHERE id=?':
                'INSERT INTO work_interviews(type,stage,interviewer,preparation,nextAction,id) VALUES(?,?,?,?,?,?)',
                [$type,atsText($d,'stage'),$interviewer,atsText($d,'preparation',4000),atsText($d,'nextAction',500),$id]);
            $feedback=[];
            foreach (WORK_FEEDBACK as $key) $feedback[$key]=atsText($d,$key,2000);
            query('INSERT INTO work_feedback(interview,feedback,actor,updated) VALUES(?,?,?,?)
                ON CONFLICT(interview) DO UPDATE SET feedback=excluded.feedback,actor=excluded.actor,updated=excluded.updated',
                [$id,json_encode($feedback,JSON_THROW_ON_ERROR),$u['id'],$now]);
        }
    }
    query('INSERT INTO work_history(record,at,actor,change,status,start,zone,revision) VALUES(?,?,?,?,?,?,?,?)',
        [$id,$now,$u['id'],$change,$status,$start,$zone,$revision]);
    audit('work.'.$kind.'.'.strtolower($change),$u['id']);
    return $id;
}

function workBookings(array $config,int $now): ?array {
    $path=realpath($config['data_dir'].'/recruitment/booking-google/bookings.sqlite');
    if (!$path || !cv_is_private($path)) return null;
    try {
        $db=new SQLite3($path,SQLITE3_OPEN_READONLY);
        $db->enableExceptions(true);
        $q=$db->prepare('SELECT id,name,company,topic,start,state,expires FROM bookings WHERE expires>? ORDER BY start');
        $q->bindValue(1,$now,SQLITE3_INTEGER);
        $rows=$q->execute();
        $result=[];
        while ($r=$rows->fetchArray(SQLITE3_ASSOC)) {
            $id='booking:'.hash('sha256',$r['id']);
            $result[$id]=['kind'=>'booking','id'=>$id,'title'=>implode(' · ',array_filter([$r['name'],$r['company'],$r['topic']])),
                'start'=>$r['start'],'calendar'=>workDate((int)$r['start']),'status'=>$r['state'],'expires'=>$r['expires']];
        }
        return $result;
    } catch (Throwable) {return null;}
}

function workNotifications(array $records,array $targets,string $today,array $p): array {
    global $now,$u;
    $user=$u['id'];
    $horizon=gmdate('Y-m-d',$now+7*86400);
    $active=[];
    foreach ($records as $id=>$row) {
        $reason=null;
        if ($row['kind']==='task' && $row['status']!=='Completed') {
            if ($row['assignee']===$user) $reason='Assigned to you';
            if ($row['due']<$today) $reason='Overdue task';
        }
        if ($row['kind']==='follow' && $row['due']<=$horizon) $reason=$row['due']<$today?'Overdue follow-up':'Follow-up due';
        if (in_array($row['kind'],['interview','meeting'],true) && in_array($row['status'],['Scheduled','Rescheduled'],true)
            && $row['start']>=$now && $row['start']<=$now+7*86400 && empty($targets[$row['link']]['optOut'])) {
            $reason=$row['kind']==='meeting'?'Upcoming commercial meeting':'Upcoming interview';
        }
        if (!$reason) continue;
        $key=hash('sha256',implode('|',[$id,$reason,$row['due'] ?? $row['start'],$row['assignee'] ?? '']));
        $active[$key]=['id'=>$id,'reason'=>$reason,'key'=>$key];
    }
    $prior=query('SELECT fingerprint,seen FROM work_notifications WHERE user=?',[$user])->fetchAll(PDO::FETCH_KEY_PAIR);
    foreach (array_diff_key($prior,$active) as $key=>$_) query('DELETE FROM work_notifications WHERE user=? AND fingerprint=?',[$user,$key]);
    foreach (array_diff_key($active,$prior) as $key=>$_) query('INSERT INTO work_notifications(user,fingerprint,created) VALUES(?,?,?)',[$user,$key,$now]);
    if ($p['op']==='seen') {
        $keys=$p['keys'] ?? [];
        atsCheck(is_array($keys) && count($keys)>0);
        foreach ($keys as $key) {
            atsCheck(is_string($key) && isset($active[$key]),'STALE');
            query('UPDATE work_notifications SET seen=COALESCE(seen,?) WHERE user=? AND fingerprint=?',[$now,$user,$key]);
            $prior[$key]=$now;
        }
        audit('work.notifications.read',$user);
    }
    foreach ($active as $key=>&$n) $n['read']=isset($prior[$key]);
    unset($n);
    return array_values($active);
}

function workResult(array $p): array {
    global $c,$now,$u;
    $op=$p['op'] ?? '';
    atsCheck(in_array($op,['poll','list','detail','save','seen'],true),'INVALID_ACTION');
    $ats=atsState();
    $crm=crmResult(['op'=>'list'],$ats);
    $targets=workTargets($ats,$crm);
    $records=workRecords($targets);
    if ($op==='detail') {
        $id=atsText($p,'id');
        atsCheck(isset($records[$id]),'NOT_AVAILABLE');
        return ['record'=>workDetail($records[$id])];
    }
    $users=query("SELECT id,email FROM users WHERE role='admin' ORDER BY email")->fetchAll(PDO::FETCH_KEY_PAIR);
    $saved=null;
    if ($op==='save') {
        $saved=workSave($p,$records,$targets,$users);
        $records=workRecords($targets);
    }
    $activity=[];
    $history=query('SELECT record,change,at FROM work_history ORDER BY seq DESC');
    while (count($activity)<6 && ($item=$history->fetch(PDO::FETCH_ASSOC))) {
        if (isset($records[$item['record']])) $activity[]=$item;
    }
    foreach ($crm['followups'] as $f) {
        $link=$f['kind'].':'.$f['id'];
        $id='follow:'.$link;
        $records[$id]=['id'=>$id,'kind'=>'follow','link'=>$link,'title'=>'Follow-up · '.$targets[$link]['name'],
            'due'=>$f['date'],'status'=>'CRM reminder','owner'=>$crm[$f['kind']][$f['id']]['owner']];
    }
    foreach ($targets as $link=>$target) if (!empty($target['cv'])) {
        $id='cv:'.$link;
        $records[$id]=['id'=>$id,'kind'=>'document','title'=>'Private CV','category'=>'Candidate CV','link'=>$link,
            'status'=>'Private source · access disabled','expires'=>$target['expires'],'external'=>true];
    }
    $bookings=workBookings($c,$now);
    $records+=$bookings ?? [];
    $today=gmdate('Y-m-d',$now);
    $notifications=workNotifications($records,$targets,$today,$p);
    return compact('records','targets','notifications','users','activity','today','saved','now')+
        ['user'=>$u['id'],'calendarDay'=>substr(workDate($now),0,10),'bookingsAvailable'=>$bookings!==null,
        'limited'=>$ats['limited'],'options'=>WORK_OPTIONS,'zones'=>DateTimeZone::listIdentifiers()];
}
