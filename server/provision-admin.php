<?php
if (PHP_SAPI !== 'cli' || stream_isatty(STDIN) || $argc !== 3) exit(1);
umask(0077);
$config = require ($argv[1] ?? '');
$email = strtolower($argv[2] ?? '');
function stopProvisioning(string $message): never {
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}
if (!filter_var($email,FILTER_VALIDATE_EMAIL) || !is_dir($config['data_dir'])) {
    stopProvisioning('Check email and private data directory.');
}
$password = rtrim((string) fgets(STDIN, 75), "\r\n");
if (strlen($password)<16 || strlen($password)>72 || str_contains($password, "\0")) {
    stopProvisioning('Invalid password. Use 16–72 bytes.');
}
$hash = password_hash($password, PASSWORD_DEFAULT);
unset($password);
set_exception_handler(static function(Throwable $error) {
    stopProvisioning('Provisioning failed. Check database permissions and whether the account already exists.');
});
$db = new PDO('sqlite:'.$config['data_dir'].'/operations-staging.sqlite');
$db->exec("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,password TEXT,role TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,created INTEGER,seen INTEGER);
CREATE TABLE IF NOT EXISTS audit(at INTEGER,event TEXT,uid INTEGER,source TEXT);
CREATE INDEX IF NOT EXISTS audit_time ON audit(at)");
$db->beginTransaction();
$db->prepare("INSERT INTO users(email,password,role) VALUES(?,?,'admin')")->execute([$email,$hash]);
$db->prepare("INSERT INTO audit VALUES(strftime('%s','now'),'provision',?,NULL)")->execute([$db->lastInsertId()]);
$db->commit();
echo "Staging administrator created.\n";
