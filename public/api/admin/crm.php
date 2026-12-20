<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }
require_once __DIR__.'/crm-schema.php';

const CRM_STAGES=['New Lead','Contacted','Qualified','Discovery','Proposal Sent','Negotiation','Won','Lost'];
const CRM_OPTIONS=[
    'relationship'=>['Prospect','Active Client','Inactive Client','Partner'],
    'role'=>['HR','Talent Acquisition','Hiring Manager','Decision Maker','Procurement','Other'],
    'priority'=>['Low','Normal','High','Urgent'],
    'fee'=>['Fixed recruitment fee','Percentage-based recruitment fee','Retained search','Custom arrangement'],
    'activity'=>['Call','Email','Meeting','Note','Follow-up'],
    'stage'=>CRM_STAGES,
];
const CRM_FIELDS=[
    'company'=>'name legal website linkedin industry size country city tax specialties needs relationship source owner last follow',
    'contact'=>'name title department email phone linkedin country owner role source purpose preferences last follow',
    'opportunity'=>'name owner service positions source priority estimate currency fee probability closing nextAction follow reason',
];
const CRM_TABLES=['company'=>'crm_companies','contact'=>'crm_contacts','opportunity'=>'crm_opportunities'];

function crmEvent(string $entity,string $event): void {
    global $now,$u;
    query('INSERT INTO crm_events(entity,event,at,actor) VALUES(?,?,?,?)',[$entity,$event,$now,$u['id']]);
}

function crmRows(string $kind): array {
    $result=[];
    foreach (atsRows('SELECT * FROM '.CRM_TABLES[$kind]) as $r) {
        $profile=json_decode($r['profile'],true,512,JSON_THROW_ON_ERROR);
        unset($r['profile']);
        $result[$r['id']]=$r+$profile;
    }
    return $result;
}

function crmActivity(string $kind,array $row,string $type,string $body): void {
    global $now,$u,$c;
    atsCheck(in_array($type,CRM_OPTIONS['activity'],true) && $body!=='');
    $expires=$now+privacy_enquiry_days($c)*86400;
    query('INSERT INTO crm_activities(company,contact,opportunity,kind,body,at,actor,expires) VALUES(?,?,?,?,?,?,?,?)',
        [$row['company'] ?? $row['id'],$kind==='contact'?$row['id']:null,$kind==='opportunity'?$row['id']:null,
        $type,$body,$now,$u['id'],min($expires,$row['expires'] ?? PHP_INT_MAX)]);
}

function crmFields(string $kind,array $d): array {
    global $now;
    $out=[];
    foreach (explode(' ',CRM_FIELDS[$kind]) as $key) {
        $s=atsText($d,$key,in_array($key,['service','needs','specialties','purpose','preferences','reason','nextAction'])?2000:500);
        if ($s!=='') {
            if (isset(CRM_OPTIONS[$key])) atsCheck(in_array($s,CRM_OPTIONS[$key],true));
            if (in_array($key,['last','follow','closing'])) atsCheck(atsDate($s) && ($key!=='last'||$s<=gmdate('Y-m-d',$now)));
            if (in_array($key,['website','linkedin'])) {
                $host=strtolower((string)parse_url($s,PHP_URL_HOST));
                atsCheck(filter_var($s,FILTER_VALIDATE_URL)!==false && in_array(parse_url($s,PHP_URL_SCHEME),['http','https'],true)
                    && parse_url($s,PHP_URL_USER)===null && ($key!=='linkedin'||$host==='linkedin.com'||str_ends_with($host,'.linkedin.com')));
            }
        }
        $out[$key]=$s;
    }
    atsCheck($out['name']!=='');
    if ($kind==='company') atsCheck($out['relationship']!=='');
    if ($kind==='contact') {
        atsCheck($out['purpose']!=='' && $out['source']!=='' && $out['role']!=='');
        atsCheck($out['email']==='' || filter_var($out['email'],FILTER_VALIDATE_EMAIL)!==false);
        $out['optOut']=($d['optOut'] ?? false);
        atsCheck(is_bool($out['optOut']));
        if ($out['optOut']) $out['follow']='';
    }
    if ($kind==='opportunity') {
        $out['currency']=strtoupper($out['currency']);
        atsCheck($out['service']!=='');
        atsCheck($out['positions']==='' || preg_match('/^[1-9]\d{0,5}$/D',$out['positions'])===1);
        atsCheck($out['probability']==='' || (preg_match('/^\d{1,3}(\.\d{1,2})?$/D',$out['probability'])===1 && (float)$out['probability']<=100));
        atsCheck($out['currency']==='' || preg_match('/^[A-Z]{3}$/D',$out['currency'])===1);
        atsCheck($out['estimate']==='' || ($out['currency']!=='' && preg_match('/^\d{1,11}(\.\d{1,2})?$/D',$out['estimate'])===1),'INVALID_VALUE');
    }
    return $out;
}

function crmIdentifier(string $key,string $value): string {
    $value=mb_strtolower(trim($value));
    if ($key==='phone') {
        $digits=preg_replace('/\D/','',$value);
        return strlen($digits)>=8?$digits:'';
    }
    if ($key==='tax') return preg_replace('/[^\pL\d]/u','',$value);
    if ($key==='website') return preg_replace('/^www\./','',(string)parse_url($value,PHP_URL_HOST));
    if ($key==='linkedin') return rtrim((string)parse_url($value,PHP_URL_PATH),'/');
    return $value;
}

function crmDuplicate(string $kind,array $profile,array $rows,string $id,bool $confirmed): void {
    $keys=$kind==='company'?['tax','website','linkedin']:['email','phone','linkedin'];
    foreach ($rows as $old) {
        if ($old['id']===$id) continue;
        foreach ($keys as $key) {
            $value=crmIdentifier($key,$profile[$key]);
            if ($value!=='' && $value===crmIdentifier($key,$old[$key])) throw new DomainException('DUPLICATE');
        }
        if ($kind==='company' && !$confirmed && mb_strtolower($profile['name'])===mb_strtolower($old['name']))
            throw new DomainException('SIMILAR_NAME');
    }
}

// Read only business submissions. Never copy sender identity, messages or attachments.
function crmSource(string $ref): array {
    global $c,$now;
    atsCheck(preg_match('/^[a-f0-9]{24}$/D',$ref)===1,'INVALID_SOURCE');
    $path=realpath($c['data_dir'].'/recruitment/enquiries.sqlite');
    atsCheck($path && cv_is_private($path),'INVALID_SOURCE');
    $db=new SQLite3($path,SQLITE3_OPEN_READONLY);
    $stmt=$db->prepare('SELECT details,category,expires FROM submissions WHERE reference=?');
    $stmt->bindValue(1,$ref,SQLITE3_TEXT);
    $r=$stmt->execute()->fetchArray(SQLITE3_ASSOC);
    atsCheck($r && $r['expires']>$now,'INVALID_SOURCE');
    $d=json_decode($r['details'],true,512,JSON_THROW_ON_ERROR);
    $type=$r['category'];
    $label=match($type) {
        'GENERAL_CONTACT'=>($d['Enquiry type'] ?? '')==='company'?'Company contact':'',
        'HIRING_REQUEST'=>'Hiring request','COMMERCIAL_PROPOSAL'=>'Proposal request',
        'RECRUITMENT_PARTNERSHIP'=>'Partnership enquiry',default=>''
    };
    $name=$d['Company name'] ?? $d['Company'] ?? '';
    atsCheck($label!=='' && $name!=='','INVALID_SOURCE');
    $company=['name'=>$name,'website'=>$d['Company website'] ?? '','industry'=>$d['Industry'] ?? '',
        'size'=>$d['Company size'] ?? '','source'=>$label,'relationship'=>'Prospect'];
    $deal=['source'=>$label,'service'=>$d['Position title'] ?? $d['Type of recruitment support required'] ?? $d['Preferred type of collaboration'] ?? '',
        'positions'=>$d['Number of vacancies'] ?? ''];
    $link=query('SELECT company,opportunity FROM crm_sources WHERE reference=?',[$ref])->fetch(PDO::FETCH_ASSOC);
    return compact('company','deal','type','link')+['expires'=>$r['expires']];
}

function crmRevision(array $row,array $p): void {
    atsCheck(($p['revision'] ?? null)===$row['revision'],'STALE');
}

function crmSave(array $p,array $state,string $op): string {
    global $now,$u;
    $kind=atsText($p,'kind');
    atsCheck(isset(CRM_TABLES[$kind]));
    $table=CRM_TABLES[$kind];
    $id=atsText($p,'id');
    $old=null;
    if ($id!=='') {
        $old=$state[$kind][$id] ?? null;
        atsCheck((bool)$old,'NOT_AVAILABLE');
        crmRevision($old,$p);
    } else $id=bin2hex(random_bytes(12));
    $d=$p['fields'] ?? [];
    atsCheck(is_array($d));
    $company=$kind==='company'?$id:($old['company'] ?? atsText($d,'company'));
    $parent=$state['company'][$company] ?? null;
    $confirmed=($p['confirmed'] ?? null)===true;
    if ($op==='erase') {
        atsCheck($kind==='contact' && $old && $confirmed);
        query('DELETE FROM crm_contacts WHERE id=?',[$id]);
        crmEvent($id,'Contact erased');
        return $id;
    }
    atsCheck(($kind==='company' && !$old) || ($parent && !$parent['archived']),'NOT_AVAILABLE');
    $ref=atsText($p,'ref');
    $source=$ref!==''?crmSource($ref):null;
    if ($source) {
        atsCheck($confirmed,'CONFIRM_REQUIRED');
        $link=$source['link'];
        if ($op==='linkSource' || ($kind==='company' && !$old && $op==='save')) {
            atsCheck(!$link,'ALREADY_LINKED');
            if ($op==='linkSource') {
                atsCheck($kind==='company' && $old);
                query('UPDATE crm_companies SET revision=revision+1 WHERE id=?',[$id]);
            } else $d=$source['company'];
        } else {
            atsCheck($op==='save' && !$old && $kind==='opportunity' && $link && $link['company']===$company && !$link['opportunity'],'ALREADY_LINKED');
            $d['source']=$source['deal']['source'];
        }
    }
    if ($op==='linkSource') {
        atsCheck((bool)$source);
    } elseif ($op==='archive') {
        atsCheck($kind==='company' && $old && $confirmed);
        query('UPDATE crm_companies SET archived=1,revision=revision+1 WHERE id=?',[$id]);
    } elseif ($op==='activity') {
        atsCheck((bool)$old);
        $activity=atsText($d,'activity');
        crmActivity($kind,$old,$activity,atsText($d,'body',4000));
        if ($kind!=='opportunity' && in_array($activity,['Call','Meeting','Email'],true)) {
            query("UPDATE $table SET profile=json_set(profile,'$.last',?),revision=revision+1 WHERE id=?",[gmdate('Y-m-d',$now),$id]);
        } else query("UPDATE $table SET revision=revision+1 WHERE id=?",[$id]);
    } elseif ($op==='createJob'||$op==='linkJob') {
        atsCheck($old && $kind!=='contact' && $confirmed,'CONFIRM_REQUIRED');
        if ($op==='createJob') {
            $d['company']=$parent['name'];
            $job=atsSave(['fields'=>$d],['candidates'=>[],'jobs'=>[],'applications'=>[]],'job');
        } else {
            $job=atsText($d,'job');
            $existing=query('SELECT revision,company_ref,archived FROM ats_jobs WHERE id=?',[$job])->fetch(PDO::FETCH_ASSOC);
            atsCheck($existing && !$existing['archived'] && !$existing['company_ref'],'ALREADY_LINKED');
            atsCheck($existing['revision']===($p['jobRevision'] ?? null),'STALE');
        }
        query('UPDATE ats_jobs SET company_ref=?,revision=revision+1 WHERE id=?',[$company,$job]);
        query('INSERT INTO crm_jobs(job,company,opportunity) VALUES(?,?,?)',[$job,$company,$kind==='opportunity'?$id:null]);
        query("UPDATE $table SET revision=revision+1 WHERE id=?",[$id]);
        atsEvent($job,'Company linked');
    } elseif ($op==='save'||$op==='move') {
        if ($op==='move') {
            atsCheck($kind==='opportunity' && $old && ($d['stage'] ?? '')!==$old['stage']);
            $d=['stage'=>atsText($d,'stage'),'reason'=>atsText($d,'reason',2000)]+$old;
        }
        $profile=crmFields($kind,$d);
        if ($kind!=='opportunity') crmDuplicate($kind,$profile,$state[$kind],$id,($p['distinct'] ?? false)===true);
        if ($kind==='company') {
            $columns=[];
        } elseif ($kind==='contact') {
            $date=atsText($d,'retainThrough');
            atsCheck(atsDate($date),'RETENTION');
            $expires=strtotime($date.' UTC')+86400;
            atsCheck($expires>$now && (!$old || $expires<=$old['expires']),'RETENTION');
            $primary=($d['primary'] ?? false)===true;
            if ($primary) atsCheck(!query('SELECT 1 FROM crm_contacts WHERE company=? AND is_primary=1 AND id<>?',[$company,$id])->fetchColumn(),'PRIMARY_EXISTS');
            if ($old && $old['optOut'] && !$profile['optOut']) atsCheck($confirmed,'CONFIRM_REQUIRED');
            if ($old && !$old['optOut'] && $profile['optOut']) {
                query("UPDATE crm_opportunities SET profile=json_set(profile,'$.follow',''),revision=revision+1 WHERE contact=?",[$id]);
            }
            $columns=['company'=>$company,'is_primary'=>(int)$primary,'expires'=>$expires];
        } else {
            $stage=atsText($d,'stage');
            $contact=atsText($d,'contact');
            atsCheck(in_array($stage,CRM_STAGES,true));
            if ($contact!=='') atsCheck(($state['contact'][$contact]['company'] ?? null)===$company,'INVALID_CONTACT');
            if ($contact!=='' && $state['contact'][$contact]['optOut']) $profile['follow']='';
            $changed=!$old || $stage!==$old['stage'];
            if (in_array($stage,['Won','Lost'],true)) {
                if ($changed) atsCheck($confirmed && $profile['reason']!=='','DECISION_REQUIRED');
                else $profile['reason']=$old['reason'];
            } else $profile['reason']='';
            if (!$old) atsCheck($confirmed,'CONFIRM_REQUIRED');
            $columns=['company'=>$company,'contact'=>$contact?:null,'stage'=>$stage];
        }
        $columns['profile']=json_encode($profile,JSON_THROW_ON_ERROR);
        // Table and column names come exclusively from the maps above.
        if ($old) {
            $set=implode('=?,',array_keys($columns)).'=?';
            query("UPDATE $table SET $set,revision=revision+1 WHERE id=?",[...array_values($columns),$id]);
        } else {
            $names=implode(',',array_keys($columns));
            $params=str_repeat('?,',count($columns));
            query("INSERT INTO $table ($names,id) VALUES ($params?)",[...array_values($columns),$id]);
        }
        if ($kind==='opportunity' && $changed) {
            query('INSERT INTO crm_history(opportunity,stage,reason,at,actor) VALUES(?,?,?,?,?)',[$id,$stage,$profile['reason'],$now,$u['id']]);
        }
        $note=atsText($d,'note',4000);
        if ($note!=='') crmActivity($kind,['id'=>$id]+$columns,'Note',$note);
    } else throw new DomainException('INVALID_ACTION');
    if ($source) {
        if ($kind==='company') query('INSERT INTO crm_sources(reference,category,company,expires) VALUES(?,?,?,?)',[$ref,$source['type'],$company,$source['expires']]);
        else query('UPDATE crm_sources SET opportunity=? WHERE reference=?',[$id,$ref]);
    }
    crmEvent($id,match($op){
        'archive'=>'Archived','activity'=>'Activity logged','move'=>'Sales stage changed',
        'createJob'=>'Job created','linkJob'=>'Job linked','linkSource'=>'Enquiry linked',
        default=>$old?'Updated':'Created'
    });
    return $id;
}

function crmResult(array $p,?array $ats=null): array {
    global $now;
    $op=atsText($p,'op');
    $state=[];
    foreach (CRM_TABLES as $kind=>$table) $state[$kind]=crmRows($kind);
    if ($op==='source') {
        $source=crmSource(atsText($p,'ref'));
        $options=[];
        foreach ($state['company'] as $r) {
            if (!$r['archived']) $options[]=array_intersect_key($r,array_flip(['id','name','website','city','revision']));
        }
        return $source+compact('options');
    }
    if ($op==='timeline') {
        $kind=atsText($p,'kind');
        $id=atsText($p,'id');
        atsCheck(isset(CRM_TABLES[$kind],$state[$kind][$id]),'NOT_AVAILABLE');
        $where=$kind==='company'?'company=? AND contact IS NULL AND opportunity IS NULL':"$kind=?";
        $events=query('SELECT event AS kind,at,email AS actor FROM crm_events JOIN users ON users.id=actor WHERE entity=? ORDER BY crm_events.id DESC',[$id])->fetchAll(PDO::FETCH_ASSOC);
        $activities=query("SELECT kind,body,at,email AS actor FROM crm_activities JOIN users ON users.id=actor WHERE $where ORDER BY crm_activities.id DESC",[$id])->fetchAll(PDO::FETCH_ASSOC);
        $history=query('SELECT stage,reason,at,email AS actor FROM crm_history JOIN users ON users.id=actor WHERE opportunity=? ORDER BY crm_history.id DESC',[$id])->fetchAll(PDO::FETCH_ASSOC);
        $sources=$kind==='contact'?[]:query("SELECT category,reference FROM crm_sources WHERE $kind=?",[$id])->fetchAll(PDO::FETCH_ASSOC);
        return compact('events','activities','history','sources');
    }
    if (!in_array($op,['list','metrics'],true)) return ['saved'=>crmSave($p,$state,$op)];
    $today=gmdate('Y-m-d',$now);
    $counts=['Prospects'=>0,'Active clients'=>0,'Open opportunities'=>0,'Won'=>0,'Lost'=>0,'Upcoming'=>0,'Overdue'=>0];
    $amounts=$followups=[];
    foreach ($state as $kind=>$rows) foreach ($rows as $id=>$row) {
        $company=$state['company'][$row['company'] ?? $id];
        if ($company['archived']) continue;
        if ($kind==='company') {
            if ($row['relationship']==='Prospect') $counts['Prospects']++;
            if ($row['relationship']==='Active Client') $counts['Active clients']++;
        }
        if ($kind==='opportunity') {
            if (in_array($row['stage'],['Won','Lost'],true)) {
                $counts[$row['stage']]++;
                continue;
            }
            $counts['Open opportunities']++;
            if ($row['estimate']!=='') {
                $currency=$row['currency'];
                $amounts[$currency]=($amounts[$currency] ?? 0)+(int)round((float)$row['estimate']*100);
            }
            if ($state['contact'][$row['contact']]['optOut'] ?? false) continue;
        }
        if (!$row['follow'] || !empty($row['optOut'])) continue;
        $date=$row['follow'];
        $counts[$date<$today?'Overdue':'Upcoming']++;
        $followups[]=compact('kind','id','date');
    }
    usort($followups,fn($a,$b)=>strcmp($a['date'],$b['date']));
    $summary=compact('counts','amounts','today');
    if ($op==='metrics') return $summary;
    $jobs=[];
    $ats??=atsState();
    $opportunities=query('SELECT job,opportunity FROM crm_jobs')->fetchAll(PDO::FETCH_KEY_PAIR);
    foreach ($ats['jobs'] as $id=>$job) {
        $jobs[$id]=array_intersect_key($job,array_flip(['id','revision','title','company','company_ref','status','archived']))+
            ['opportunity'=>$opportunities[$id] ?? null,'applications'=>0,'hires'=>0];
    }
    foreach ($ats['applications'] as $app) {
        $jobs[$app['job']]['applications']++;
        if ($app['stage']==='Hired') $jobs[$app['job']]['hires']++;
    }
    return $state+$summary+compact('jobs','followups')+['options'=>CRM_OPTIONS,'statuses'=>ATS_STATUSES,'limited'=>$ats['limited']];
}
