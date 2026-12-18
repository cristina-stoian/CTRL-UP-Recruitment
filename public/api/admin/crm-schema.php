<?php
declare(strict_types=1);
if (!defined('OPERATIONS_READ')) { http_response_code(404); exit; }

function crmMigrate(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS crm_migrations(version INTEGER PRIMARY KEY, applied INTEGER NOT NULL)');
    $version=(int)$db->query('SELECT MAX(version) FROM crm_migrations')->fetchColumn();
    if ($version>1) throw new RuntimeException();
    if ($version===1) return;
    $db->exec(<<<'SQL'
CREATE TABLE crm_companies(
    id TEXT PRIMARY KEY, profile TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0,
    revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE crm_contacts(
    id TEXT PRIMARY KEY, company TEXT NOT NULL REFERENCES crm_companies,
    profile TEXT NOT NULL, expires INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
    is_primary INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX crm_contact_expiry ON crm_contacts(expires);
CREATE INDEX crm_contact_company ON crm_contacts(company);
CREATE UNIQUE INDEX crm_primary ON crm_contacts(company) WHERE is_primary=1;
CREATE TABLE crm_opportunities(
    id TEXT PRIMARY KEY, company TEXT NOT NULL REFERENCES crm_companies,
    contact TEXT REFERENCES crm_contacts ON DELETE SET NULL, profile TEXT NOT NULL,
    stage TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX crm_sales ON crm_opportunities(company,stage);
CREATE INDEX crm_sales_contact ON crm_opportunities(contact);
CREATE TRIGGER crm_contact_removed BEFORE DELETE ON crm_contacts BEGIN
    UPDATE crm_opportunities SET revision=revision+1, profile=json_set(profile,'$.follow','') WHERE contact=OLD.id;
END;
CREATE TABLE crm_history(
    id INTEGER PRIMARY KEY, opportunity TEXT NOT NULL REFERENCES crm_opportunities,
    stage TEXT NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL, actor INTEGER NOT NULL REFERENCES users(id)
);
CREATE INDEX crm_transitions ON crm_history(opportunity,id);
CREATE TABLE crm_activities(
    id INTEGER PRIMARY KEY, company TEXT NOT NULL REFERENCES crm_companies,
    contact TEXT REFERENCES crm_contacts ON DELETE CASCADE,
    opportunity TEXT REFERENCES crm_opportunities, kind TEXT NOT NULL,
    body TEXT NOT NULL, at INTEGER NOT NULL, actor INTEGER NOT NULL REFERENCES users(id),
    expires INTEGER NOT NULL
);
CREATE INDEX crm_activity_expiry ON crm_activities(expires);
CREATE INDEX crm_activity_company ON crm_activities(company,id);
CREATE TABLE crm_sources(
    reference TEXT PRIMARY KEY, category TEXT NOT NULL, company TEXT NOT NULL REFERENCES crm_companies,
    opportunity TEXT UNIQUE REFERENCES crm_opportunities, expires INTEGER NOT NULL
);
CREATE TABLE crm_jobs(
    job TEXT PRIMARY KEY REFERENCES ats_jobs, company TEXT NOT NULL REFERENCES crm_companies,
    opportunity TEXT REFERENCES crm_opportunities
);
CREATE INDEX crm_job_company ON crm_jobs(company);
CREATE TABLE crm_events(
    id INTEGER PRIMARY KEY, entity TEXT NOT NULL, event TEXT NOT NULL, at INTEGER NOT NULL,
    actor INTEGER REFERENCES users(id)
);
CREATE INDEX crm_timeline ON crm_events(entity,id);
INSERT INTO crm_migrations VALUES(1,strftime('%s','now'));
SQL);
}

function crmPurge(PDO $db,int $now): int {
    if (!$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='crm_migrations'")->fetchColumn()) return 0;
    $count=0;
    foreach (['crm_activities','crm_contacts','crm_sources'] as $table) {
        $stmt=$db->prepare("DELETE FROM $table WHERE expires<=?");
        $stmt->execute([$now]);
        $count+=$stmt->rowCount();
    }
    if ($count) $db->prepare("INSERT INTO crm_events(entity,event,at) VALUES('retention','Expired CRM records removed',?)")->execute([$now]);
    return $count;
}
