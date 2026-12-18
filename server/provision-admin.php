<?php
if (PHP_SAPI !== 'cli' || !stream_isatty(STDIN)) exit(1);
umask(0077);
$config = require ($argv[1] ?? '');
$email = strtolower($argv[2] ?? '');
if (!filter_var($email,FILTER_VALIDATE_EMAIL) || !is_dir($config['data_dir'])) exit("Check email and private data directory.\n");
echo "New staging password (16–72 bytes): ";
system('stty -echo',$status);
if ($status) exit(1);
try {
    $password = rtrim(fgets(STDIN),"\r\n");
} finally {
    system('stty echo');
    echo "\n";
}
if (strlen($password)<16 || strlen($password)>72) exit("Invalid length.\n");
$db = new PDO('sqlite:'.$config['data_dir'].'/operations-staging.sqlite');
$db->exec("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,password TEXT,role TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,created INTEGER,seen INTEGER);
CREATE TABLE IF NOT EXISTS audit(at INTEGER,event TEXT,uid INTEGER,source TEXT);
CREATE INDEX IF NOT EXISTS audit_time ON audit(at)");
$db->beginTransaction();
$db->prepare("INSERT INTO users(email,password,role) VALUES(?,?,'admin')")->execute([$email,password_hash($password,PASSWORD_DEFAULT)]);
$db->prepare("INSERT INTO audit VALUES(strftime('%s','now'),'provision',?,NULL)")->execute([$db->lastInsertId()]);
$db->commit();
echo "Staging administrator created.\n";
