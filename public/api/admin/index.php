<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $data=[]): never {
    http_response_code($status);
    echo json_encode($data, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
set_exception_handler(static function(Throwable $e){ reply(503); });
require_once dirname(__DIR__).'/cv-sharing.php';
$host = 'staging.ctrl-up.ro';
if (($_SERVER['HTTPS'] ?? '') !== 'on' || $_SERVER['HTTP_HOST'] !== $host
    || $_SERVER['SERVER_NAME'] !== $host) reply(403,['code'=>'FORBIDDEN']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://'.$host
    || ($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json') reply(403,['code'=>'FORBIDDEN']);
$c = cv_config();
if (($c['operations_staging'] ?? false)!==true || strlen($c['hash_salt'] ?? '')<32 || str_starts_with($c['hash_salt'],'REPLACE_WITH')) reply(503);
$file = realpath($c['data_dir'].'/operations-staging.sqlite');
if (!$file || !cv_is_private($file)) reply(503);
$db = new PDO('sqlite:'.$file);
$db->exec('PRAGMA busy_timeout=5000');
function query(string $sql, array $params=[]): PDOStatement {
    global $db;
    $s=$db->prepare($sql);
    $s->execute($params);
    return $s;
}
if (!query("SELECT 1 FROM users LIMIT 1")->fetchColumn()) reply(503);
$p=json_decode(file_get_contents('php://input',false,null,0,131072),true);
$action=$p['action'] ?? '';
$now=time();
$cookie='__Host-operations';
$raw=$_COOKIE[$cookie] ?? '';
$key=hash('sha256',$raw);
$flags=['secure'=>true,'httponly'=>true,'samesite'=>'Strict','path'=>'/'];
$source=hash_hmac('sha256',$_SERVER['REMOTE_ADDR'],$c['hash_salt']);
function audit(string $event, ?int $uid=null): void {
    global $now,$source;
    query('INSERT INTO audit VALUES(?,?,?,?)',[$now,$event,$uid,$source]);
}
if ($action==='login') {
    if (!is_string($p['email'] ?? null) || !is_string($p['password'] ?? null)) reply(403,['code'=>'INVALID_CREDENTIALS']);
    $email=strtolower(trim($p['email'] ?? ''));
    $password=$p['password'] ?? '';
    $db->exec('BEGIN IMMEDIATE');
    $attempts=query("SELECT count(*) FROM audit WHERE event='attempt' AND at>? AND source=?",[$now-900,$source])->fetchColumn();
    if ($attempts>=6) {
        $db->exec('COMMIT');
        reply(429);
    }
    audit('attempt');
    $db->exec('COMMIT');
    $u=query('SELECT * FROM users WHERE email=?',[$email])->fetch();
    if (!password_verify($password,$u['password'] ?? query('SELECT password FROM users LIMIT 1')->fetchColumn())
        || strlen($password)>72 || !$u || $u['role']!=='admin') {
        audit('denied');
        reply(403,['code'=>'INVALID_CREDENTIALS']);
    }
    $db->beginTransaction();
    query('DELETE FROM sessions WHERE token=? OR seen<=? OR created<=?',[$key,$now-1800,$now-28800]);
    $raw=bin2hex(random_bytes(32));
    query('INSERT INTO sessions VALUES(?,?,?,?)',[hash('sha256',$raw),$u['id'],$now,$now]);
    audit('login',$u['id']);
    $db->commit();
    $u['created']=$u['seen']=$now;
    setcookie($cookie,$raw,$flags);
} else {
    $u=query('SELECT users.*,seen,created FROM sessions JOIN users ON users.id=uid WHERE token=?',[$key])->fetch();
    if (!$u || $u['seen']<=$now-1800 || $u['created']<=$now-28800) {
        if ($u) {
            query('DELETE FROM sessions WHERE token=?',[$key]);
            audit('expired',$u['id']);
        }
        $expired=$raw!=='';
        if ($expired) setcookie($cookie,'',$flags+['expires'=>1]);
        if ($action==='session') reply(200,['authenticated'=>false,'expired'=>$expired]);
        reply(403,['code'=>$expired ? 'SESSION_EXPIRED' : 'AUTH_REQUIRED']);
    }
    if ($u['role']!=='admin') reply(403,['code'=>'FORBIDDEN']);
    if ($action!=='session') {
        if (!is_string($p['csrf'] ?? null) || !hash_equals(hash_hmac('sha256','csrf',$raw),$p['csrf'])) {
            reply(403,['code'=>'CSRF_INVALID']);
        }
        if ($action==='logout') {
            query('DELETE FROM sessions WHERE token=?',[$key]);
            setcookie($cookie,'',$flags+['expires'=>1]);
            audit('logout',$u['id']);
            reply(200,['authenticated'=>false]);
        }
        if (!in_array($action,['read','ats','crm','work'],true)) reply(403,['code'=>'FORBIDDEN']);
        $poll=$action==='work' && ($p['op'] ?? '')==='poll';
        if (!$poll) {
            query('UPDATE sessions SET seen=? WHERE token=?',[$now,$key]);
            audit('read',$u['id']);
        }
        define('OPERATIONS_READ',true);
        if ($action!=='read') {
            require __DIR__.'/ats.php';
            try {
                reply(200,operationsDispatch($p,$action)+['remaining'=>min($poll?$u['seen']+1800-$now:1800,$u['created']+28800-$now)]);
            } catch (DomainException $e) {
                reply(422,['code'=>$e->getMessage()]);
            }
        }
        require __DIR__.'/records.php';
        reply(200,operationsRecords($c,$p,$now)+['remaining'=>min(1800,$u['created']+28800-$now)]);
    }
}
reply(200,['authenticated'=>true,'remaining'=>min($u['created']+28800,$u['seen']+1800)-$now,'email'=>$u['email'],'csrf'=>hash_hmac('sha256','csrf',$raw)]);
