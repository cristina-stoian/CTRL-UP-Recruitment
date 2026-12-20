<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }

function workMigrate(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS work_migrations(version INTEGER PRIMARY KEY, applied INTEGER NOT NULL)');
    $version=(int)$db->query('SELECT MAX(version) FROM work_migrations')->fetchColumn();
    if ($version>1) throw new RuntimeException();
    if ($version===1) return;
    $db->exec(<<<'SQL'
CREATE TABLE work_records(
    id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('task','interview','meeting','document')),
    title TEXT NOT NULL, created INTEGER NOT NULL, creator INTEGER NOT NULL REFERENCES users(id),
    expires INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
    candidate TEXT REFERENCES ats_candidates ON DELETE CASCADE,
    application TEXT REFERENCES ats_applications ON DELETE CASCADE,
    job TEXT REFERENCES ats_jobs ON DELETE CASCADE,
    company TEXT REFERENCES crm_companies ON DELETE CASCADE,
    contact TEXT REFERENCES crm_contacts ON DELETE CASCADE,
    opportunity TEXT REFERENCES crm_opportunities ON DELETE CASCADE,
    interview TEXT REFERENCES work_interviews(id) ON DELETE CASCADE,
    CHECK((candidate IS NOT NULL)+(application IS NOT NULL)+(job IS NOT NULL)+(company IS NOT NULL)+
          (contact IS NOT NULL)+(opportunity IS NOT NULL)+(interview IS NOT NULL)<=1)
);
CREATE INDEX work_expiry ON work_records(expires);
CREATE INDEX work_application ON work_records(application);
CREATE INDEX work_candidate ON work_records(candidate);
CREATE INDEX work_contact ON work_records(contact);
CREATE INDEX work_interview ON work_records(interview);
CREATE TABLE work_tasks(
    id TEXT PRIMARY KEY REFERENCES work_records ON DELETE CASCADE,
    description TEXT NOT NULL, category TEXT NOT NULL, priority TEXT NOT NULL,
    assignee INTEGER NOT NULL REFERENCES users(id), due TEXT NOT NULL,
    status TEXT NOT NULL, completed INTEGER
);
CREATE INDEX work_assigned ON work_tasks(assignee,status,due);
CREATE TABLE work_events(
    id TEXT PRIMARY KEY REFERENCES work_records ON DELETE CASCADE,
    start INTEGER NOT NULL, zone TEXT NOT NULL, duration INTEGER NOT NULL,
    location TEXT NOT NULL, status TEXT NOT NULL
);
CREATE INDEX work_start ON work_events(start);
CREATE TABLE work_interviews(
    id TEXT PRIMARY KEY REFERENCES work_events ON DELETE CASCADE,
    type TEXT NOT NULL, stage TEXT NOT NULL, interviewer TEXT NOT NULL,
    preparation TEXT NOT NULL, nextAction TEXT NOT NULL
);
CREATE TABLE work_feedback(
    interview TEXT PRIMARY KEY REFERENCES work_interviews ON DELETE CASCADE,
    feedback TEXT NOT NULL, actor INTEGER NOT NULL REFERENCES users(id), updated INTEGER NOT NULL
);
CREATE TABLE work_documents(
    id TEXT PRIMARY KEY REFERENCES work_records ON DELETE CASCADE,
    category TEXT NOT NULL, version TEXT NOT NULL, availability TEXT NOT NULL,
    uploader INTEGER REFERENCES users(id)
);
CREATE TABLE work_history(
    seq INTEGER PRIMARY KEY, record TEXT NOT NULL REFERENCES work_records ON DELETE CASCADE,
    at INTEGER NOT NULL, actor INTEGER NOT NULL REFERENCES users(id), change TEXT NOT NULL,
    status TEXT NOT NULL, start INTEGER, zone TEXT, revision INTEGER NOT NULL, UNIQUE(record,revision)
);
CREATE TABLE work_notifications(
    user INTEGER NOT NULL REFERENCES users(id), fingerprint TEXT NOT NULL,
    created INTEGER NOT NULL, seen INTEGER, PRIMARY KEY(user,fingerprint)
);
INSERT INTO work_migrations VALUES(1,strftime('%s','now'));
SQL);
}

function workPurge(PDO $db,int $now): int {
    if (!$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='work_migrations'")->fetchColumn()) return 0;
    $stmt=$db->prepare('DELETE FROM work_records WHERE expires<=?');
    $stmt->execute([$now]);
    $count=$stmt->rowCount();
    // Only opaque notification keys are persisted. Retire orphaned user receipts.
    $db->exec("DELETE FROM work_notifications WHERE user NOT IN (SELECT id FROM users WHERE role='admin')");
    return $count;
}
