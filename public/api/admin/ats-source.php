<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }

// Resolve only the requested reference. Never load a document or an analysis.
function atsSource(array $config,string $type,string $ref,int $now): ?array {
    if (!privacy_candidate_enabled($config)) return null;
    $version=privacy_terms()['version'];
    if ($type==='TALENT_NETWORK' && preg_match('/^[a-f0-9]{24}$/D',$ref)) {
        $path=realpath($config['data_dir'].'/recruitment/talent.sqlite');
        if (!$path || !cv_is_private($path)) return null;
        $db=new SQLite3($path,SQLITE3_OPEN_READONLY);
        $db->enableExceptions(true);
        $stmt=$db->prepare("SELECT details,expires,extension FROM submissions WHERE reference=? AND category='TALENT_NETWORK'");
        $stmt->bindValue(1,$ref,SQLITE3_TEXT);
        $row=$stmt->execute()->fetchArray(SQLITE3_ASSOC);
        if (!$row || $row['expires']<=$now) return null;
        $d=json_decode($row['details'],true,512,JSON_THROW_ON_ERROR);
        $consent=$d['Participation consent'] ?? [];
        if (($consent['accepted'] ?? false)!==true || ($consent['version'] ?? '')!==$version) return null;
        $profile=['name'=>trim(($d['First name'] ?? '').' '.($d['Last name'] ?? ''))];
        $map=['email'=>'Email address','phone'=>'Phone number','location'=>'Current city and country',
            'role'=>'Current or most recent job title','specialization'=>'Professional specialisation',
            'skills'=>'Technical skills and technologies','years'=>'Relevant years of experience',
            'employment'=>'Preferred employment type','work'=>'Preferred working arrangement',
            'availability'=>'Availability and notice period','salary'=>'Expected compensation',
            'currency'=>'Currency','basis'=>'Compensation basis','period'=>'Compensation period',
            'linkedin'=>'LinkedIn profile URL','portfolio'=>'Portfolio or GitHub URL'];
        foreach ($map as $key=>$label) $profile[$key]=$d[$label] ?? '';
        $expires=(int)$row['expires'];
        $cv=!empty($row['extension']);
    } elseif ($type==='JOOBLE' && preg_match('/^[a-f0-9]{32}$/D',$ref)) {
        $root=getenv('CTRLUP_CANDIDATE_DATA_DIR') ?: ($config['candidate_data_dir'] ?? '');
        if (!$root || !($base=realpath($root)) || !cv_is_private($base)) return null;
        $dir="$base/registration-$ref";
        $file="$dir/profile.json";
        if (is_link($dir) || is_link($file) || !is_readable($file)) return null;
        $d=json_decode(file_get_contents($file),true,512,JSON_THROW_ON_ERROR);
        $consent=$d['retentionConsent'] ?? [];
        $expires=min((int)($d['expiresAt'] ?? 0),(int)($d['futureContactUntil'] ?? 0));
        if (($d['reference'] ?? '')!==$ref || ($d['registrationConsent'] ?? false)!==true ||
            ($d['futureContactConsent'] ?? false)!==true || ($consent['accepted'] ?? false)!==true ||
            ($consent['version'] ?? '')!==$version || $expires<=$now) return null;
        $profile=['name'=>$d['fullName'] ?? '','location'=>$d['currentLocation'] ?? '',
            'role'=>$d['currentRole'] ?? '','years'=>(string)($d['yearsOfExperience'] ?? '')];
        foreach (['email','phone','linkedin','additionalSkills'] as $key) $profile[$key]=$d[$key] ?? '';
        $cv=!is_link("$dir/cv.pdf") && is_file("$dir/cv.pdf");
    } else return null;
    $profile['source']=$type==='JOOBLE'?'Jooble':'Talent Network';
    $profile['basisRecord']='Future opportunities · consent '.$version.' · '.($consent['at'] ?? '');
    return compact('type','ref','profile','expires','cv','version');
}
