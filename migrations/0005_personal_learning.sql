ALTER TABLE user_preferences ADD COLUMN learning_retention_days INTEGER NOT NULL DEFAULT 30
  CHECK (learning_retention_days IN (7,30,90));

CREATE TABLE learning_corrections (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  language TEXT NOT NULL CHECK(language IN ('en','ar','bn','ur','hi')),
  original TEXT NOT NULL,
  edited TEXT NOT NULL,
  rule TEXT,
  updated_rule TEXT,
  status TEXT NOT NULL CHECK(status IN ('processing','failed','none','pending','accepted','rejected','superseded')),
  reason TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (org_id,user_id,id),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id)
);
CREATE INDEX learning_recent ON learning_corrections(org_id,user_id,created_at DESC);

CREATE TABLE learning_versions (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  language TEXT NOT NULL CHECK(language IN ('en','ar','bn','ur','hi')),
  revision INTEGER NOT NULL,
  rules TEXT NOT NULL CHECK(json_valid(rules)),
  correction_id TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (org_id,user_id,language,revision),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id)
);

CREATE TABLE learning_rate (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  used INTEGER NOT NULL CHECK(used BETWEEN 1 AND 5),
  PRIMARY KEY (org_id,user_id,bucket),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id)
);

CREATE TRIGGER pause_learning_tasks AFTER UPDATE OF learning_enabled ON user_preferences
WHEN NEW.learning_enabled=0 AND OLD.learning_enabled=1
BEGIN
  UPDATE learning_corrections SET status='failed' WHERE user_id=NEW.user_id AND status='processing';
END;
