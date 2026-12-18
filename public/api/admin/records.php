<?php
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }

function sourceRows(string $path,string $sql): Generator {

    $db=new SQLite3($path,SQLITE3_OPEN_READONLY);
    $db->enableExceptions(true);
    $rows=$db->query($sql);
    while ($row=$rows->fetchArray(SQLITE3_ASSOC)) yield $row;
}

function operationsRecords(array $config,array $filter,int $now): array {
    $base=$config['data_dir'];
    $root=$base.'/recruitment';
    $sources=[
        'Talent and candidate contacts'=>"$root/talent.sqlite",
        'Business enquiries'=>"$root/enquiries.sqlite",
        'Jooble'=>getenv('CTRLUP_CANDIDATE_DATA_DIR') ?: ($config['candidate_data_dir'] ?? ''),
        'Shared CVs'=>"$base/cv-consents.json",
        'Bookings'=>"$root/booking-google/bookings.sqlite",
    ];
    $records=$meetings=$unavailable=[];
    $add=static function($type,$ref,$time,$details) use (&$records) {
        if (!$ref || !$time || !is_array($details)) throw new RuntimeException();
        $records[$type.':'.$ref] ??= compact('type','ref','time','details');
    };
    foreach ($sources as $label=>$path) {
        try {
            if (!$path || !($resolved=realpath($path)) || !cv_is_private($resolved) || !is_readable($resolved)) {
                throw new RuntimeException();
            }
            if ($label==='Jooble') {
                foreach (new DirectoryIterator($resolved) as $entry) {
                    if (!str_starts_with($entry->getFilename(),'registration-')) continue;
                    $profile=$entry->getPathname().'/profile.json';
                    if ($entry->isLink() || is_link($profile) || !is_readable($profile)) throw new RuntimeException();
                    $r=json_decode(file_get_contents($profile),true,512,JSON_THROW_ON_ERROR);
                    if (!is_array($r) || !isset($r['reference'],$r['registrationTimestamp'],$r['expiresAt'])) throw new RuntimeException();
                    if (($r['expiresAt'] ?? 0)<=$now || ($r['registrationConsent'] ?? false)!==true) continue;
                    $fields=['fullName','email','phone','currentLocation','currentRole','yearsOfExperience','additionalSkills','message'];
                    if (($r['assessmentExpiresAt'] ?? $r['expiresAt'])>$now) {
                        array_push($fields,'selectedOpportunityId','selectedOpportunityTitle','selectedOpportunityCompany',
                            'selectedOpportunityLocation','selectedOpportunityCategory','selectedOpportunitySource');
                    }
                    $add('JOOBLE',$r['reference'],strtotime($r['registrationTimestamp']),array_intersect_key($r,array_flip($fields)));
                }
            } elseif ($label==='Shared CVs') {
                $ledger=json_decode(file_get_contents($resolved),true,512,JSON_THROW_ON_ERROR);
                if (!is_array($ledger)) throw new RuntimeException();
                foreach ($ledger as $r) {
                    if (($r['status'] ?? '')==='sent' && ($r['sharing_consent']['accepted'] ?? false)===true && ($r['expires_at'] ?? 0)>$now)
                        $add('SHARED_CV',$r['reference'],strtotime($r['consented_at']),['Delivery'=>'Accepted','Consent version'=>$r['consent_version']]);
                }
            } elseif ($label==='Bookings') {
                foreach (sourceRows($resolved,'SELECT id,created,start,name,email,company,topic,state,expires FROM bookings ORDER BY start') as $r) {
                    if ($r['expires']<=$now) continue;
                    $details=array_intersect_key($r,array_flip(['name','email','company','topic','state']));
                    $details['Meeting UTC']=gmdate('Y-m-d H:i',$r['start']);
                    $add('BOOKING',$r['id'],$r['created'],$details);
                    if ($r['start']>$now && $r['state']==='confirmed' && count($meetings)<5)
                        $meetings[]=['time'=>$r['start'],'name'=>$r['name'],'topic'=>$r['topic']];
                }
            } else {
                foreach (sourceRows($resolved,'SELECT reference,category,submitted,details,expires FROM submissions') as $r) {
                    if ($r['expires']!==null && $r['expires']<=$now) continue;
                    $details=json_decode($r['details'],true,512,JSON_THROW_ON_ERROR);
                    $add($r['category'],$r['reference'],strtotime($r['submitted']),$details);
                }
            }
        } catch (Throwable) {
            // Preserve readable sources without exposing storage or exception details.
            $unavailable[]=$label;
        }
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
        if ($filter['search']!=='') {
            $text=$r['ref'].' '.str_replace('_',' ',$r['type']).' '.implode(' ',array_filter($r['details'],'is_scalar'));
            if (mb_stripos($text,$filter['search'])===false) continue;
        }
        $matches[]=$r;
    }
    krsort($days);
    usort($matches,static fn($a,$b)=>[$b['time'],$b['ref']]<=>[$a['time'],$a['ref']]);
    if ($filter['ascending']) $matches=array_reverse($matches);
    return compact('unavailable','total','fresh','business','days','meetings')+[
        'count'=>count($matches),'rows'=>array_slice($matches,max(0,(int)$filter['page']-1)*15,15)];
}
