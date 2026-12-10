ALTER TABLE users ADD COLUMN updated_at INTEGER;
ALTER TABLE users ADD COLUMN last_login_at INTEGER;

ALTER TABLE memberships ADD COLUMN is_owner INTEGER NOT NULL DEFAULT 0
  CHECK (is_owner = 0 OR (is_owner = 1 AND role = 'admin'));
ALTER TABLE invitations ADD COLUMN is_owner INTEGER NOT NULL DEFAULT 0
  CHECK (is_owner = 0 OR (is_owner = 1 AND role = 'admin'));
ALTER TABLE invitations ADD COLUMN accepted_by TEXT;
ALTER TABLE organizations ADD COLUMN bootstrap_owner_email TEXT;

CREATE TABLE user_preferences (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id),
  full_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  department TEXT NOT NULL,
  interface_language TEXT NOT NULL CHECK (interface_language IN ('en', 'ar')),
  output_language TEXT NOT NULL CHECK (output_language IN ('en', 'ar')),
  style_notes TEXT NOT NULL DEFAULT '',
  history_enabled INTEGER NOT NULL DEFAULT 0 CHECK (history_enabled IN (0, 1)),
  learning_enabled INTEGER NOT NULL DEFAULT 0 CHECK (learning_enabled IN (0, 1)),
  onboarded_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE account_write_limits (
  identity_key TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  used INTEGER NOT NULL CHECK (used >= 1)
);
CREATE INDEX account_write_window ON account_write_limits(window_start);
