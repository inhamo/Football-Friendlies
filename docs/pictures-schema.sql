-- Database grassroots-pictures (binding PICTURES_DB)
-- To bring a reported picture back:  UPDATE pictures SET down = 0, checked = 1 WHERE id = '...';
-- To remove it for good:             DELETE FROM pictures WHERE id = '...';
CREATE TABLE IF NOT EXISTS pictures (id TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT NOT NULL, sport TEXT NOT NULL, match TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', day TEXT NOT NULL DEFAULT '', w INTEGER NOT NULL, h INTEGER NOT NULL, at INTEGER NOT NULL, only_for TEXT NOT NULL DEFAULT '', down INTEGER NOT NULL DEFAULT 0, checked INTEGER NOT NULL DEFAULT 0, data BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS pictures_at ON pictures (sport, at);
CREATE INDEX IF NOT EXISTS pictures_uid ON pictures (uid, at);
CREATE TABLE IF NOT EXISTS reports (id TEXT NOT NULL, uid TEXT NOT NULL, why TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, PRIMARY KEY (id, uid));
