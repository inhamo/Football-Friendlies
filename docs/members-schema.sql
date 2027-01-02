-- For the owner's page (functions/api/members.js). Kept in the same database as the alerts.
CREATE TABLE IF NOT EXISTS members (uid TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', login TEXT NOT NULL DEFAULT '', sport TEXT NOT NULL DEFAULT '', has TEXT NOT NULL DEFAULT '', step TEXT NOT NULL DEFAULT '', alerts TEXT NOT NULL DEFAULT '', minor INTEGER NOT NULL DEFAULT 0, first INTEGER NOT NULL, last INTEGER NOT NULL, told INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, id TEXT NOT NULL, src TEXT NOT NULL DEFAULT '', PRIMARY KEY (day, id));
-- settings 'owner' holds the one account that may read the list
