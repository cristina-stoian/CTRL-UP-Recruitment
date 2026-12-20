<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli' || $argc!==2) exit(1);
$root=realpath($argv[1]);
if (!$root || basename($root)!=='staging.ctrl-up.ro') exit(1);
define('OPERATIONS_READ',true);
require $root.'/public_html/api/admin/ats-schema.php';
$config=require $root.'/ctrlup-config.php';
$file=realpath($config['data_dir'].'/operations-staging.sqlite');
if (!$file || str_starts_with($file,$root.'/public_html/')) exit(1);
$db=new PDO('sqlite:'.$file);
$db->exec('PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000');
$db->beginTransaction();
$count=atsPurge($db,time());
$crmFile=$root.'/public_html/api/admin/crm-schema.php';
if (is_file($crmFile)) {
    require $crmFile;
    $removed=crmPurge($db,time());
}
$workFile=$root.'/public_html/api/admin/work-schema.php';
if (is_file($workFile)) {
    require $workFile;
    $workRemoved=workPurge($db,time());
}
$db->commit();
if (isset($workRemoved)) echo "Expired operational records removed: $workRemoved\n";
if (isset($removed)) echo "Expired CRM records removed: $removed\n";
echo "Expired ATS profiles removed: $count\n";
