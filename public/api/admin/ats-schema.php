<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }

// The caller holds a write transaction on the private staging database.
function atsMigrate(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS ats_migrations(version INTEGER PRIMARY KEY, applied INTEGER NOT NULL)');
    $version=(int)$db->query('SELECT MAX(version) FROM ats_migrations')->fetchColumn();
    if ($version>1) throw new RuntimeException();
    if ($version===1) return;
    $db->exec(<<<'SQL'
CREATE TABLE ats_candidates(
    id TEXT PRIMARY KEY, profile TEXT NOT NULL, expires INTEGER NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX ats_expiry ON ats_candidates(expires);
CREATE TABLE ats_sources(
    type TEXT NOT NULL, reference TEXT NOT NULL, candidate TEXT NOT NULL REFERENCES ats_candidates ON DELETE CASCADE,
    PRIMARY KEY(type,reference)
);
CREATE INDEX ats_source_owner ON ats_sources(candidate);
CREATE TABLE ats_jobs(
    id TEXT PRIMARY KEY, profile TEXT NOT NULL, status TEXT NOT NULL, company_ref TEXT,
    archived INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE ats_applications(
    id TEXT PRIMARY KEY, candidate TEXT NOT NULL REFERENCES ats_candidates ON DELETE CASCADE,
    job TEXT NOT NULL REFERENCES ats_jobs, stage TEXT NOT NULL, recruiter TEXT NOT NULL,
    applied TEXT NOT NULL, updated INTEGER NOT NULL, entered INTEGER NOT NULL,
    nextAction TEXT NOT NULL, reason TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
    UNIQUE(candidate,job)
);
CREATE INDEX ats_job_stage ON ats_applications(job,stage);
CREATE TABLE ats_history(
    id INTEGER PRIMARY KEY, application TEXT NOT NULL REFERENCES ats_applications ON DELETE CASCADE,
    stage TEXT NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL, actor INTEGER NOT NULL REFERENCES users(id)
);
CREATE INDEX ats_history_owner ON ats_history(application,id);
CREATE TABLE ats_notes(
    id INTEGER PRIMARY KEY, candidate TEXT REFERENCES ats_candidates ON DELETE CASCADE,
    job TEXT REFERENCES ats_jobs, application TEXT REFERENCES ats_applications ON DELETE CASCADE,
    body TEXT NOT NULL, at INTEGER NOT NULL, actor INTEGER NOT NULL REFERENCES users(id),
    CHECK ((candidate IS NOT NULL)+(job IS NOT NULL)+(application IS NOT NULL)=1)
);
CREATE INDEX ats_note_candidate ON ats_notes(candidate);
CREATE INDEX ats_note_application ON ats_notes(application);
CREATE TABLE ats_events(
    id INTEGER PRIMARY KEY, entity TEXT NOT NULL, event TEXT NOT NULL,
    at INTEGER NOT NULL, actor INTEGER REFERENCES users(id)
);
CREATE INDEX ats_timeline ON ats_events(entity,id);
INSERT INTO ats_migrations VALUES(1,strftime('%s','now'));
SQL);
}

function atsPurge(PDO $db,int $now): int {
    $purge=$db->prepare('DELETE FROM ats_candidates WHERE expires<=?');
    $purge->execute([$now]);
    $count=$purge->rowCount();
    if ($count) $db->prepare("INSERT INTO ats_events(entity,event,at) VALUES('retention','Expired profiles removed',?)")->execute([$now]);
    return $count;
}
