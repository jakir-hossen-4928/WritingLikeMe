CREATE TABLE platform_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  registration INTEGER NOT NULL DEFAULT 1 CHECK (registration IN (0,1)),
  generation INTEGER NOT NULL DEFAULT 1 CHECK (generation IN (0,1)),
  learning INTEGER NOT NULL DEFAULT 1 CHECK (learning IN (0,1)),
  history INTEGER NOT NULL DEFAULT 1 CHECK (history IN (0,1)),
  workers_ai INTEGER NOT NULL DEFAULT 1 CHECK (workers_ai IN (0,1)),
  gemini INTEGER NOT NULL DEFAULT 1 CHECK (gemini IN (0,1)),
  maintenance INTEGER NOT NULL DEFAULT 0 CHECK (maintenance IN (0,1)),
  free_protection INTEGER NOT NULL DEFAULT 0 CHECK (free_protection IN (0,1)),
  day_neurons INTEGER NOT NULL DEFAULT 8000 CHECK (day_neurons BETWEEN 1 AND 10000),
  month_budget_cents INTEGER NOT NULL DEFAULT 0 CHECK (month_budget_cents BETWEEN 0 AND 10000000),
  workers_daily INTEGER NOT NULL DEFAULT 0 CHECK (workers_daily BETWEEN 0 AND 100000),
  gemini_daily INTEGER NOT NULL DEFAULT 0 CHECK (gemini_daily BETWEEN 0 AND 100000),
  feature_daily INTEGER NOT NULL DEFAULT 0 CHECK (feature_daily BETWEEN 0 AND 100000),
  monthly_requests INTEGER NOT NULL DEFAULT 0 CHECK (monthly_requests BETWEEN 0 AND 100000),
  daily_tokens INTEGER NOT NULL DEFAULT 0 CHECK (daily_tokens BETWEEN 0 AND 10000000),
  concurrent_requests INTEGER NOT NULL DEFAULT 2 CHECK (concurrent_requests BETWEEN 1 AND 10),
  max_input INTEGER NOT NULL DEFAULT 4000 CHECK (max_input BETWEEN 1 AND 4000),
  max_output INTEGER NOT NULL DEFAULT 600 CHECK (max_output BETWEEN 32 AND 1024),
  revision INTEGER NOT NULL DEFAULT 0
);
INSERT INTO platform_settings (id) VALUES (1);

CREATE TABLE ai_invocations (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  user_id TEXT REFERENCES users(id),
  provider TEXT NOT NULL CHECK (provider IN ('workers-ai','gemini')),
  model TEXT NOT NULL,
  feature TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_flight','succeeded','failed','cancelled')),
  input_tokens INTEGER,
  output_tokens INTEGER,
  reserved_tokens INTEGER NOT NULL,
  reserved_neurons INTEGER NOT NULL,
  estimated_neurons INTEGER,
  pricing_version TEXT,
  duration_ms INTEGER,
  first_token_ms INTEGER
);
CREATE INDEX ai_invocations_time ON ai_invocations(created_at);
CREATE INDEX ai_invocations_owner ON ai_invocations(user_id,created_at);
CREATE INDEX ai_invocations_provider ON ai_invocations(provider,created_at);
ALTER TABLE platform_audit ADD COLUMN request_id TEXT;
CREATE UNIQUE INDEX platform_audit_request ON platform_audit(request_id) WHERE request_id IS NOT NULL;
