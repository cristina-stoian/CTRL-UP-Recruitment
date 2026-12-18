<?php
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }

function sourceRows(string $path,string $sql): Generator {
    if (!is_file($path)) return;
    if (!cv_is_private(realpath($path))) throw new RuntimeException();
    $db=new SQLite3($path,SQLITE3_OPEN_READONLY);
    $db->enableExceptions(true);
    $rows=$db->query($sql);
    while ($row=$rows->fetchArray(SQLITE3_ASSOC)) yield $row;
}

function operationsRecords(array $config,array $filter,int $now): array {
    $base=$config['data_dir'];
    $root=$base.'/recruitment';
    $records=$meetings=[];
    $add=static function($type,$ref,$time,$details) use (&$records) {
        $records[]=compact('type','ref','time','details');
    };
    foreach (['talent','enquiries'] as $name) {
        foreach (sourceRows("$root/$name.sqlite",'SELECT reference,category,submitted,details,expires FROM submissions') as $r) {
            if ($r['expires']!==null && $r['expires']<=$now) continue;
            $details=json_decode($r['details'],true,512,JSON_THROW_ON_ERROR);
            $add($r['category'],$r['reference'],strtotime($r['submitted']),$details);
        }
    }
    $dir=getenv('CTRLUP_CANDIDATE_DATA_DIR') ?: ($config['candidate_data_dir'] ?? '');
    if ($dir && is_dir($dir) && cv_is_private(realpath($dir))) {
        foreach (glob($dir.'/registration-*/profile.json') as $path) {
            $r=json_decode(file_get_contents($path),true,512,JSON_THROW_ON_ERROR);
            if (($r['expiresAt'] ?? 0)<=$now || empty($r['registrationConsent'])) continue;
            $fields=['fullName','email','phone','currentLocation','currentRole','yearsOfExperience','additionalSkills','message','selectedOpportunityTitle','selectedOpportunityCompany'];
            $add('JOOBLE',$r['reference'],strtotime($r['registrationTimestamp']),array_intersect_key($r,array_flip($fields)));
        }
    }
    $ledger=$base.'/cv-consents.json';
    if (is_file($ledger)) {
        foreach (json_decode(file_get_contents($ledger),true,512,JSON_THROW_ON_ERROR) as $r) {
            if (($r['status'] ?? '')==='sent' && ($r['sharing_consent']['accepted'] ?? false)===true && ($r['expires_at'] ?? PHP_INT_MAX)>$now)
                $add('SHARED_CV',$r['reference'],strtotime($r['consented_at']),['Delivery'=>'Accepted','Consent version'=>$r['consent_version']]);
        }
    }
    foreach (sourceRows("$root/booking-google/bookings.sqlite",'SELECT id,created,start,name,email,company,topic,state FROM bookings ORDER BY start') as $r) {
        $details=array_intersect_key($r,array_flip(['name','email','company','topic','state']));
        $details['Meeting UTC']=gmdate('Y-m-d H:i',$r['start']);
        $add('BOOKING',$r['id'],$r['created'],$details);
        if ($r['start']>$now && $r['state']==='confirmed' && count($meetings)<5)
            $meetings[]=['time'=>$r['start'],'name'=>$r['name'],'topic'=>$r['topic']];
    }
    $candidates=['TALENT_NETWORK','JOOBLE'];
    $companies=['HIRING_REQUEST','COMMERCIAL_PROPOSAL','RECRUITMENT_PARTNERSHIP'];
    $total=$fresh=$business=0;
    $days=$matches=[];
    foreach ($records as $r) {
        $candidate=in_array($r['type'],$candidates,true);
        $total+=(int)$candidate;
        $day=gmdate('Y-m-d',$r['time']);
        if ($day<($filter['from'] ?: '0000') || $day>($filter['to'] ?: '9999')) continue;
        $fresh+=(int)$candidate;
        $business+=(int)(in_array($r['type'],$companies,true) ||
            ($r['type']==='GENERAL_CONTACT' && ($r['details']['Enquiry type'] ?? '')==='company'));
        $days[$day]=($days[$day] ?? 0)+1;
        if ($filter['category'] && $filter['category']!==$r['type']) continue;
        if ($filter['search']!=='' && stripos(json_encode($r,JSON_UNESCAPED_UNICODE),$filter['search'])===false) continue;
        $matches[]=$r;
    }
    krsort($days);
    usort($matches,static fn($a,$b)=>[$b['time'],$b['ref']]<=>[$a['time'],$a['ref']]);
    if ($filter['ascending']) $matches=array_reverse($matches);
    return compact('total','fresh','business','days','meetings')+[
        'count'=>count($matches),'rows'=>array_slice($matches,max(0,(int)$filter['page']-1)*15,15)];
}
