-- WLM-004 initial schema for D1.
-- UTC timestamps: integer milliseconds. IDs: UUID strings supplied by the app.
-- App must verify Access identity, active membership and ownership on every query.
-- Validate JSON rule/patch schemas and byte lengths in TypeScript; no raw prompts here.

CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  issuer TEXT NOT NULL,
  subject TEXT NOT NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at INTEGER NOT NULL,
  UNIQUE (issuer, subject)
);
CREATE TABLE organizations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  history_retention_days INTEGER NOT NULL DEFAULT 30 CHECK (history_retention_days BETWEEN 1 AND 90),
  created_at INTEGER NOT NULL
);
CREATE TABLE memberships (
  org_id TEXT NOT NULL REFERENCES organizations(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('member','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (org_id, user_id)
);
CREATE INDEX memberships_by_user ON memberships(user_id,status,org_id);
CREATE TABLE invitations (
  id TEXT PRIMARY KEY NOT NULL,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  email_normalized TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('member','admin')),
  created_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','revoked','expired')),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (org_id,created_by) REFERENCES memberships(org_id,user_id)
);
CREATE UNIQUE INDEX invitation_pending ON invitations(org_id,email_normalized) WHERE status='pending';
CREATE INDEX invitation_lookup ON invitations(email_normalized,status,expires_at);
CREATE TABLE writing_samples (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en','ar')),
  mode TEXT NOT NULL CHECK (mode IN ('general','whatsapp','email')),
  text TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  approved_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER,
  PRIMARY KEY (org_id,user_id,id),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id),
  CHECK ((status='active' AND text IS NOT NULL AND length(text) BETWEEN 5 AND 2000 AND revoked_at IS NULL) OR
         (status='revoked' AND text IS NULL AND revoked_at IS NOT NULL))
);
CREATE INDEX samples_retrieval ON writing_samples(org_id,user_id,language,mode,status,approved_at DESC,id);
CREATE TABLE profile_heads (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en','ar')),
  mode TEXT NOT NULL CHECK (mode IN ('general','whatsapp','email')),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  active_version_id TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (org_id,user_id,language,mode),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id),
  FOREIGN KEY (org_id,user_id,language,mode,active_version_id)
    REFERENCES profile_versions(org_id,user_id,language,mode,id) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE profile_versions (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  language TEXT NOT NULL,
  mode TEXT NOT NULL,
  id TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version > 0),
  base_revision INTEGER NOT NULL CHECK (base_revision >= 0),
  rules_json TEXT NOT NULL CHECK (json_valid(rules_json)),
  origin TEXT NOT NULL CHECK (origin IN ('manual','sample_analysis','feedback','restore')),
  feedback_operation_id TEXT, -- historical provenance; validate same-owner proposal in app
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','approved','invalidated','rejected')),
  created_at INTEGER NOT NULL,
  approved_at INTEGER,
  PRIMARY KEY (org_id,user_id,language,mode,id),
  FOREIGN KEY (org_id,user_id,language,mode) REFERENCES profile_heads(org_id,user_id,language,mode)
);
CREATE TABLE profile_source_samples (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  language TEXT NOT NULL,
  mode TEXT NOT NULL,
  version_id TEXT NOT NULL,
  sample_id TEXT NOT NULL,
  PRIMARY KEY (org_id,user_id,language,mode,version_id,sample_id),
  FOREIGN KEY (org_id,user_id,language,mode,version_id) REFERENCES profile_versions(org_id,user_id,language,mode,id),
  FOREIGN KEY (org_id,user_id,sample_id) REFERENCES writing_samples(org_id,user_id,id)
);
CREATE INDEX source_sample_lookup ON profile_source_samples(org_id,user_id,sample_id);
CREATE TABLE operations (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('generation','profile_analysis','feedback')),
  idempotency_key TEXT NOT NULL,
  request_hmac TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','succeeded','blocked','failed','abandoned')),
  result_status TEXT CHECK (result_status IN ('ready','needs_review','blocked')),
  target_language TEXT CHECK (target_language IN ('en','ar')),
  mode TEXT CHECK (mode IN ('general','whatsapp','email')),
  profile_version_id TEXT,
  profile_language TEXT,
  profile_mode TEXT,
  model_id TEXT,
  prompt_version TEXT,
  input_tokens INTEGER CHECK (input_tokens >= 0),
  output_tokens INTEGER CHECK (output_tokens >= 0),
  provider_attempts INTEGER NOT NULL DEFAULT 0 CHECK (provider_attempts >= 0),
  error_code TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  PRIMARY KEY (org_id,user_id,id),
  UNIQUE (org_id,user_id,idempotency_key),
  FOREIGN KEY (org_id,user_id) REFERENCES memberships(org_id,user_id),
  CHECK ((profile_version_id IS NULL AND profile_language IS NULL AND profile_mode IS NULL) OR
         (profile_version_id IS NOT NULL AND profile_language IS NOT NULL AND profile_mode IS NOT NULL AND profile_language IN ('en','ar') AND profile_mode IN ('general','whatsapp','email')))
  -- Profile identifier is historical metadata, not a live foreign key, to permit privacy deletion.
);
CREATE INDEX operations_org_usage ON operations(org_id,created_at,kind,status);
CREATE INDEX operations_cleanup ON operations(status,created_at);
CREATE TABLE saved_outputs (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  operation_id TEXT NOT NULL,
  text TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 2000),
  source TEXT NOT NULL CHECK (source IN ('generated','user_edited')),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (org_id,user_id,operation_id),
  FOREIGN KEY (org_id,user_id,operation_id) REFERENCES operations(org_id,user_id,id)
);
CREATE INDEX history_expiry ON saved_outputs(expires_at);
CREATE INDEX history_owner ON saved_outputs(org_id,user_id,created_at DESC,operation_id);
CREATE TABLE feedback_proposals (
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  operation_id TEXT NOT NULL,
  generation_id TEXT NOT NULL,
  language TEXT NOT NULL,
  mode TEXT NOT NULL,
  base_version_id TEXT NOT NULL,
  base_revision INTEGER NOT NULL CHECK (base_revision >= 0),
  patch_json TEXT NOT NULL CHECK (json_valid(patch_json)),
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','accepted','rejected','invalidated')),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (org_id,user_id,operation_id),
  FOREIGN KEY (org_id,user_id,operation_id) REFERENCES operations(org_id,user_id,id),
  FOREIGN KEY (org_id,user_id,generation_id) REFERENCES operations(org_id,user_id,id),
  FOREIGN KEY (org_id,user_id,language,mode,base_version_id) REFERENCES profile_versions(org_id,user_id,language,mode,id)
);
CREATE INDEX feedback_expiry ON feedback_proposals(expires_at);
CREATE TABLE quota_windows (
  scope TEXT NOT NULL CHECK (scope IN ('user','org','global')),
  scope_key TEXT NOT NULL,
  family TEXT NOT NULL CHECK (family IN ('generation','learning','provider_budget')),
  bucket_start INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0 CHECK (used >= 0),
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (scope,scope_key,family,bucket_start)
);
CREATE INDEX quota_expiry ON quota_windows(expires_at);
CREATE TABLE audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  actor_id TEXT,
  action TEXT NOT NULL,
  target_id TEXT,
  request_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
  -- No message text, prompt, email, token, IP or arbitrary JSON in audit events.
);
CREATE INDEX audit_org_time ON audit_events(org_id,created_at DESC,id);
CREATE INDEX audit_expiry ON audit_events(created_at);

CREATE TABLE privacy_requests (
  id TEXT PRIMARY KEY NOT NULL,
  org_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','running','completed','failed')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  -- Minimal deletion journal record, intentionally no FK to purged membership.
  UNIQUE (org_id,user_id,id)
);
CREATE UNIQUE INDEX privacy_open ON privacy_requests(org_id,user_id) WHERE status IN ('pending','running','failed');
CREATE INDEX privacy_jobs ON privacy_requests(status,updated_at);
