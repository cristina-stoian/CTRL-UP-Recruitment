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
$db->commit();
echo "Expired ATS profiles removed: $count\n";
