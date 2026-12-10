ALTER TABLE users ADD COLUMN firebase_uid TEXT;
ALTER TABLE users ADD COLUMN display_name TEXT;
ALTER TABLE users ADD COLUMN photo_url TEXT;
ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0,1));
ALTER TABLE users ADD COLUMN auth_provider TEXT CHECK (auth_provider IS NULL OR auth_provider='google.com');
ALTER TABLE users ADD COLUMN platform_role TEXT NOT NULL DEFAULT 'user'
  CHECK (platform_role IN ('user','admin','super_admin'));
ALTER TABLE users ADD COLUMN daily_generation_limit INTEGER NOT NULL DEFAULT 15 CHECK (daily_generation_limit BETWEEN 0 AND 1000);
ALTER TABLE users ADD COLUMN deleted_at INTEGER;
CREATE UNIQUE INDEX users_firebase_uid ON users(firebase_uid) WHERE firebase_uid IS NOT NULL;

CREATE TABLE personal_workspaces (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id),
  org_id TEXT NOT NULL UNIQUE REFERENCES organizations(id),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id)
);
CREATE TABLE platform_audit (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX platform_audit_time ON platform_audit(created_at DESC,id);
CREATE INDEX operations_platform_generation ON operations(kind,created_at);
