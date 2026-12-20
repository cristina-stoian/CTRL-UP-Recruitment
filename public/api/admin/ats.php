<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }
require_once __DIR__.'/ats-schema.php';
require_once __DIR__.'/ats-source.php';

const ATS_STAGES=['New','Screening','Shortlisted','Submitted to Client','Interview','Offer','Hired','Rejected','Withdrawn'];
const ATS_STATUSES=['Draft','Open','On Hold','Filled','Closed'];

function atsCheck(bool $ok,string $code='INVALID_FIELDS'): void {
    if (!$ok) throw new DomainException($code);
}
function atsText(array $data,string $key,int $limit=300): string {
    $value=$data[$key] ?? '';
    atsCheck(is_string($value) && mb_strlen($value)<=$limit && !str_contains($value,"\0"));
    return trim($value);
}
function atsDate(string $value): bool {
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$value,$parts)) return false;
    return checkdate((int)$parts[2],(int)$parts[3],(int)$parts[1]);
}
function atsFields(array $data,bool $job): array {
    $keys=$job ? 'title company location work employment seniority skills preferred description minimum maximum currency openings priority recruiter opened target'
        : 'name email phone location role specialization skills additionalSkills years seniority availability notice employment work salary currency basis period linkedin portfolio source basisRecord';
    $out=[];
    foreach (explode(' ',$keys) as $key) {
        $limit=match($key) {
            'description'=>10000,'skills','additionalSkills','specialization'=>2000,
            'linkedin','portfolio'=>500,default=>300
        };
        $out[$key]=atsText($data,$key,$limit);
    }
    if ($job) {
        atsCheck($out['title']!=='' && $out['company']!=='');
        atsCheck(in_array($out['priority'],['','Low','Normal','High','Urgent'],true));
        foreach (['opened','target'] as $k) atsCheck(!$out[$k] || atsDate($out[$k]));
        atsCheck(!$out['target'] || $out['target']>=$out['opened']);
        foreach (['minimum','maximum'] as $k) atsCheck($out[$k]==='' || preg_match('/^\d{1,12}(\.\d{1,2})?$/D',$out[$k])===1);
        atsCheck($out['minimum']==='' || $out['maximum']==='' || (float)$out['minimum']<=(float)$out['maximum']);
        atsCheck($out['openings']==='' || preg_match('/^[1-9]\d{0,4}$/D',$out['openings'])===1);
    } else {
        atsCheck($out['name']!=='' || $out['email']!=='' || $out['phone']!=='','IDENTITY_REQUIRED');
        atsCheck($out['email']==='' || (bool)filter_var($out['email'],FILTER_VALIDATE_EMAIL));
        atsCheck($out['years']==='' || (is_numeric($out['years']) && $out['years']>=0 && $out['years']<=100));
        foreach (['linkedin','portfolio'] as $k) {
            if ($out[$k]!=='') atsCheck((bool)filter_var($out[$k],FILTER_VALIDATE_URL) &&
                in_array(parse_url($out[$k],PHP_URL_SCHEME),['http','https'],true) && !parse_url($out[$k],PHP_URL_USER));
        }
    }
    return $out;
}
function atsEvent(string $id,string $event): void {
    global $now,$u;
    query('INSERT INTO ats_events(entity,event,at,actor) VALUES(?,?,?,?)',[$id,$event,$now,$u['id']]);
}
function atsNote(string $kind,string $id,array $data): void {
    global $now,$u;
    $body=atsText($data,'note',4000);
    if ($body!=='') query("INSERT INTO ats_notes($kind,body,at,actor) VALUES(?,?,?,?)",[$id,$body,$now,$u['id']]);
}
function atsRows(string $sql): array {
    return query($sql)->fetchAll(PDO::FETCH_ASSOC);
}
function atsResolve(string $type,string $ref): ?array {
    global $c,$now;
    try { return atsSource($c,$type,$ref,$now); }
    catch (Throwable) { return null; }
}
function atsState(): array {
    global $c,$now;
    $candidates=$jobs=$applications=$links=$blocked=[];
    $approved=privacy_candidate_enabled($c);
    foreach (atsRows('SELECT * FROM ats_sources') as $link) {
        $id=$link['candidate'];
        $source=atsResolve($link['type'],$link['reference']);
        if (!$source) { $blocked[$id]=true; continue; }
        $links[$id][]=$source;
    }
    foreach (atsRows('SELECT * FROM ats_candidates') as $row) {
        $id=$row['id'];
        if (!$approved || isset($blocked[$id])) continue;
        $sources=$links[$id] ?? [];
        $previousExpiry=$row['expires'];
        $profile=json_decode($row['profile'],true,512,JSON_THROW_ON_ERROR);
        $cv=false;
        foreach ($sources as &$source) {
            $cv=$cv || $source['cv'];
            $row['expires']=min($row['expires'],$source['expires']);
            unset($source['profile']);
        }
        unset($source);
        if ($row['expires']<$previousExpiry) {
            query('UPDATE ats_candidates SET expires=?,revision=revision+1 WHERE id=?',[$row['expires'],$id]);
            $row['revision']++;
            atsEvent($id,'Retention shortened by source');
        }
        unset($row['profile']);
        $candidates[$id]=$row+$profile+compact('sources','cv');
    }
    foreach (atsRows('SELECT * FROM ats_jobs') as $row) {
        $profile=json_decode($row['profile'],true,512,JSON_THROW_ON_ERROR);
        unset($row['profile']);
        $jobs[$row['id']]=$row+$profile;
    }
    foreach (atsRows('SELECT * FROM ats_applications') as $row) {
        if (isset($candidates[$row['candidate']])) $applications[$row['id']]=$row;
    }
    $limited=!$approved || (bool)$blocked;
    return compact('candidates','jobs','applications','limited','approved');
}
function atsMatches(array $profile,array $candidates,string $exclude=''): array {
    $matches=[];
    $phone=static fn($s)=>preg_replace('/[^0-9]/','',$s);
    $number=$phone($profile['phone']);
    foreach ($candidates as $id=>$row) {
        if ($id===$exclude) continue;
        if (($profile['email']!=='' && strcasecmp($profile['email'],$row['email'])===0)
            || (strlen($number)>=8 && $number===$phone($row['phone']))
            || ($profile['linkedin']!=='' && strcasecmp(rtrim($profile['linkedin'],'/'),rtrim($row['linkedin'],'/'))===0)) {
            $matches[]=$id;
        }
    }
    return $matches;
}
function atsExisting(array $rows,string $id,array $input): array {
    atsCheck(isset($rows[$id]) && empty($rows[$id]['archived']),'NOT_AVAILABLE');
    atsCheck(($input['revision'] ?? null)===$rows[$id]['revision'],'STALE');
    return $rows[$id];
}
function atsSave(array $p,array $state,string $op): string {
    global $now,$u;
    $id=atsText($p,'id');
    $edit=$id!=='';
    $d=$p['fields'] ?? [];
    atsCheck(is_array($d));
    $candidates=$state['candidates'];
    $jobs=$state['jobs'];
    $apps=$state['applications'];
    if ($op==='archive' || $op==='erase') {
        $job=($p['kind'] ?? '')==='job';
        atsCheck($job || ($p['kind'] ?? '')==='candidate');
        $rows=$job?$jobs:$candidates;
        atsCheck(isset($rows[$id]) && ($p['confirmed'] ?? null)===true);
        atsCheck($rows[$id]['revision']===($p['revision'] ?? null),'STALE');
        if ($op==='erase') {
            atsCheck(!$job);
            query('DELETE FROM ats_candidates WHERE id=?',[$id]);
            atsEvent($id,'Profile erased');
        } else {
            $table=$job?'ats_jobs':'ats_candidates';
            query("UPDATE $table SET archived=1,revision=revision+1 WHERE id=?",[$id]);
            atsEvent($id,'Archived');
        }
        return $id;
    }
    if (!$edit) $id=bin2hex(random_bytes(12));
    if ($op==='job') {
        $fields=atsFields($d,true);
        $status=atsText($d,'status');
        atsCheck(in_array($status,ATS_STATUSES,true));
        $args=[json_encode($fields,JSON_THROW_ON_ERROR),$status,$id];
        if ($edit) {
            atsExisting($jobs,$id,$p);
            query('UPDATE ats_jobs SET profile=?,status=?,revision=revision+1 WHERE id=?',$args);
        } else query('INSERT INTO ats_jobs(profile,status,id) VALUES(?,?,?)',$args);
        $kind='job';
    } elseif (in_array($op,['candidate','import','link'],true)) {
        atsCheck($state['approved'],'PRIVACY_REQUIRED');
        $old=$edit?atsExisting($candidates,$id,$p):null;
        $source=null;
        if ($op!=='candidate') {
            atsCheck(($op==='link')===$edit && ($p['confirmed'] ?? null)===true,'CONFIRM_REQUIRED');
            $source=atsResolve(atsText($p,'type'),atsText($p,'ref'));
            atsCheck((bool)$source,'SOURCE_RESTRICTED');
            atsCheck(!query('SELECT 1 FROM ats_sources WHERE type=? AND reference=?',[$source['type'],$source['ref']])->fetchColumn(),'ALREADY_LINKED');
            $d=$source['profile'];
            $expires=min($old['expires'] ?? PHP_INT_MAX,$source['expires']);
        } else {
            $date=atsText($d,'retainThrough');
            atsCheck(atsDate($date) && atsText($d,'basisRecord')!=='','RETENTION_REQUIRED');
            $expires=strtotime($date.' 23:59:59 UTC')+1;
            if ($old) {
                atsCheck($date<=gmdate('Y-m-d',$old['expires']-1),'RETENTION_REQUIRED');
                $expires=min($old['expires'],$expires);
                if ($old['sources']) {
                    $d['source']=$old['source'];
                    $d['basisRecord']=$old['basisRecord'];
                }
            }
        }
        atsCheck($expires>$now,'RETENTION_REQUIRED');
        $fields=atsFields($d,false);
        $matches=atsMatches($fields,$candidates,$id);
        atsCheck(!$matches,'DUPLICATE');
        if ($op==='link') {
            query('UPDATE ats_candidates SET expires=?,revision=revision+1 WHERE id=?',[$expires,$id]);
        } else {
            $args=[json_encode($fields,JSON_THROW_ON_ERROR),$expires,$id];
            if ($edit) query('UPDATE ats_candidates SET profile=?,expires=?,revision=revision+1 WHERE id=?',$args);
            else query('INSERT INTO ats_candidates(profile,expires,id) VALUES(?,?,?)',$args);
        }
        if ($source) query('INSERT INTO ats_sources(type,reference,candidate) VALUES(?,?,?)',[$source['type'],$source['ref'],$id]);
        $kind='candidate';
    } elseif ($op==='application' || $op==='move') {
        $old=$edit?atsExisting($apps,$id,$p):null;
        $candidate=$old['candidate'] ?? atsText($d,'candidate');
        $job=$old['job'] ?? atsText($d,'job');
        atsCheck(isset($candidates[$candidate],$jobs[$job]) && !$candidates[$candidate]['archived'] && !$jobs[$job]['archived'],'NOT_AVAILABLE');
        atsCheck($edit || $jobs[$job]['status']==='Open','OPEN_JOB_REQUIRED');
        $stage=atsText($d,'stage');
        atsCheck(in_array($stage,ATS_STAGES,true));
        $changed=$stage!==($old['stage'] ?? null);
        $reason=in_array($stage,['Rejected','Withdrawn'],true)?atsText($d,'reason',1000):'';
        atsCheck(!in_array($stage,['Rejected','Withdrawn'],true) || $reason!=='','REASON_REQUIRED');
        if ($op==='move') {
            atsCheck($edit && $changed);
            $d=$old;
        }
        $recruiter=atsText($d,'recruiter');
        $next=atsText($d,'nextAction',500);
        $applied=atsText($d,'applied');
        atsCheck(atsDate($applied) && $applied<=gmdate('Y-m-d',$now));
        $values=[$stage,$recruiter,$applied,$now,$changed?$now:$old['entered'],$next,$reason,$id];
        if ($edit) {
            if (!$changed) atsCheck($reason===$old['reason']);
            query('UPDATE ats_applications SET stage=?,recruiter=?,applied=?,updated=?,entered=?,nextAction=?,reason=?,revision=revision+1 WHERE id=?',$values);
        } else {
            atsCheck(!query('SELECT 1 FROM ats_applications WHERE candidate=? AND job=?',[$candidate,$job])->fetchColumn(),'DUPLICATE_APPLICATION');
            query('INSERT INTO ats_applications(stage,recruiter,applied,updated,entered,nextAction,reason,id,candidate,job) VALUES(?,?,?,?,?,?,?,?,?,?)',[...$values,$candidate,$job]);
        }
        if ($changed) query('INSERT INTO ats_history(application,stage,reason,at,actor) VALUES(?,?,?,?,?)',[$id,$stage,$reason,$now,$u['id']]);
        $kind='application';
    } else throw new DomainException('INVALID_ACTION');
    atsNote($kind,$id,$d);
    atsEvent($id,match($op){
        'link'=>'Submission linked','import'=>'Profile imported','move'=>'Stage changed',
        default=>$edit?'Updated':'Created'
    });
    return $id;
}

function atsResult(array $p): array {
    global $db,$now;
    $op=atsText($p,'op');
    $state=atsState();
    $candidates=$state['candidates'];
    $jobs=$state['jobs'];
    if ($op==='metrics') {
        $stages=array_fill_keys(ATS_STAGES,0);
        $interviews=[];
        foreach ($state['applications'] as $a) {
            if ($jobs[$a['job']]['archived'] || $candidates[$a['candidate']]['archived']) continue;
            $stages[$a['stage']]++;
            if ($a['stage']==='Interview') $interviews[$a['candidate']]=true;
        }
        return ['limited'=>$state['limited'],'stages'=>$stages,'metrics'=>[
            'Active candidates'=>count(array_filter($candidates,fn($r)=>!$r['archived'])),
            'Open jobs'=>count(array_filter($jobs,fn($r)=>!$r['archived'] && $r['status']==='Open')),
            'Active applications'=>array_sum(array_slice($stages,0,6)),
            'Interviewing'=>count($interviews),'Offers'=>$stages['Offer'],'Placements'=>$stages['Hired']
        ]];
    }
    if ($op==='source') {
        $source=atsResolve(atsText($p,'type'),atsText($p,'ref'));
        atsCheck((bool)$source,'SOURCE_RESTRICTED');
        $linked=query('SELECT candidate FROM ats_sources WHERE type=? AND reference=?',[$source['type'],$source['ref']])->fetchColumn();
        $matches=atsMatches($source['profile'],$candidates);
        $options=[];
        foreach ($candidates as $r) {
            if (!$r['archived'] && (!$matches || in_array($r['id'],$matches,true))) {
                $options[]=array_intersect_key($r,array_flip(['id','name','email','revision','expires']));
            }
        }
        return ['linked'=>(bool)$linked,'matches'=>$matches,'options'=>$options,'expires'=>$source['expires']];
    }
    if ($op==='detail') {
        $id=atsText($p,'id');
        $kind=atsText($p,'kind');
        atsCheck(in_array($kind,['candidate','job','application'],true) && isset($state[$kind.'s'][$id]),'NOT_AVAILABLE');
        $notes=query("SELECT body,at,email AS actor FROM ats_notes JOIN users ON users.id=actor WHERE $kind=? ORDER BY ats_notes.id DESC",[$id])->fetchAll(PDO::FETCH_ASSOC);
        $timeline=query('SELECT event,at,email AS actor FROM ats_events JOIN users ON users.id=actor WHERE entity=? ORDER BY ats_events.id DESC',[$id])->fetchAll(PDO::FETCH_ASSOC);
        $history=query('SELECT stage,reason,at,email AS actor FROM ats_history JOIN users ON users.id=actor WHERE application=? ORDER BY ats_history.id DESC',[$id])->fetchAll(PDO::FETCH_ASSOC);
        if ($kind==='candidate') {
            $changes=query('SELECT a.job,h.stage,h.at,u.email AS actor FROM ats_applications a
                JOIN ats_history h ON a.id=h.application JOIN users u ON h.actor=u.id
                WHERE a.candidate=? ORDER BY h.id DESC',[$id])->fetchAll(PDO::FETCH_ASSOC);
            foreach ($changes as $change) {
                $timeline[]=['event'=>$jobs[$change['job']]['title'].' · '.$change['stage'],
                    'at'=>$change['at'],'actor'=>$change['actor']];
            }
        }
        return ['record'=>$state[$kind.'s'][$id]]+compact('notes','timeline','history');
    }
    $saved=null;
    if ($op!=='list') {
        $saved=atsSave($p,$state,$op);
        if ($op==='link' || $op==='import') return compact('saved');
        $state=atsState();
    }
    foreach ($state['candidates'] as &$candidate) {
        $candidate=array_intersect_key($candidate,array_flip(['id','revision','archived','name','email','role','skills',
            'additionalSkills','specialization','location','availability','seniority','work','cv','expires']));
    }
    unset($candidate);
    foreach ($state['jobs'] as &$job) {
        $job=array_intersect_key($job,array_flip(['id','revision','archived','title','company','location','status','priority','recruiter','skills']));
    }
    unset($job);
    return $state+['saved'=>$saved,'stages'=>ATS_STAGES,'statuses'=>ATS_STATUSES];
}

function operationsDispatch(array $p,string $action): array {
    global $db,$now;
    $db->exec('PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; BEGIN IMMEDIATE');
    try {
        atsMigrate($db);
        atsPurge($db,$now);
        if ($action!=='ats') {
            require_once __DIR__.'/crm.php';
            crmMigrate($db);
            crmPurge($db,$now);
            if ($action==='work') {
                require_once __DIR__.'/work.php';
                workMigrate($db);
                workPurge($db,$now);
                $result=workResult($p);
            } else $result=crmResult($p);
        } else {
            $result=atsResult($p);
        }
        $db->exec('COMMIT');
        return $result;
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
