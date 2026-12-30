PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS mail_thread_state (
  owner_email TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'resend',
  inbox_key TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  starred INTEGER NOT NULL DEFAULT 0 CHECK (starred IN (0, 1)),
  star_type TEXT NOT NULL DEFAULT 'yellow' CHECK (star_type IN ('yellow','orange','red','purple','blue','green')),
  flag_status TEXT NOT NULL DEFAULT 'none' CHECK (flag_status IN ('none','flagged','completed')),
  flag_due_at TEXT,
  pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
  important INTEGER NOT NULL DEFAULT 0 CHECK (important IN (0, 1)),
  snoozed_until TEXT,
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner_email, provider, inbox_key, thread_id)
);

CREATE INDEX IF NOT EXISTS idx_mail_thread_state_inbox_updated
  ON mail_thread_state (owner_email, provider, inbox_key, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_mail_thread_state_snooze
  ON mail_thread_state (owner_email, provider, inbox_key, snoozed_until);
CREATE INDEX IF NOT EXISTS idx_mail_thread_state_flag
  ON mail_thread_state (owner_email, provider, inbox_key, flag_status, flag_due_at);
CREATE INDEX IF NOT EXISTS idx_mail_thread_state_pinned
  ON mail_thread_state (owner_email, provider, inbox_key, pinned, updated_at DESC);

CREATE TABLE IF NOT EXISTS mail_internal_notes (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'resend',
  inbox_key TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  author_email TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 10000),
  created_at TEXT NOT NULL,
  edited_at TEXT,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_mail_internal_notes_thread
  ON mail_internal_notes (owner_email, provider, inbox_key, thread_id, created_at DESC);

CREATE TABLE IF NOT EXISTS mail_account_links (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL,
  email_address TEXT NOT NULL,
  display_name TEXT,
  granted_scopes TEXT NOT NULL DEFAULT '[]',
  encrypted_access_token TEXT,
  encrypted_refresh_token TEXT,
  token_expires_at TEXT,
  encryption_key_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','reauth_required','revoked','error')),
  last_sync_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (owner_email, provider, provider_account_id)
);

CREATE INDEX IF NOT EXISTS idx_mail_account_links_owner_status
  ON mail_account_links (owner_email, status);

CREATE TABLE IF NOT EXISTS mail_sync_cursors (
  account_link_id TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  cursor TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (account_link_id, resource_type),
  FOREIGN KEY (account_link_id) REFERENCES mail_account_links(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mail_webhook_events (
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  account_key TEXT,
  received_at TEXT NOT NULL,
  processed_at TEXT,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','processing','processed','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  payload_hash TEXT,
  PRIMARY KEY (provider, event_id)
);

CREATE INDEX IF NOT EXISTS idx_mail_webhook_events_status
  ON mail_webhook_events (status, received_at);

CREATE TABLE IF NOT EXISTS mail_scheduled_actions (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  provider TEXT NOT NULL,
  inbox_key TEXT NOT NULL,
  thread_id TEXT,
  action_type TEXT NOT NULL CHECK (action_type IN ('snooze_wake','scheduled_send','reminder','rule_action')),
  run_at TEXT NOT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}',
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','cancelled','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mail_scheduled_actions_due
  ON mail_scheduled_actions (status, run_at);

CREATE TABLE IF NOT EXISTS mail_rules (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  account_link_id TEXT,
  inbox_key TEXT,
  name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  priority INTEGER NOT NULL DEFAULT 100,
  conditions_json TEXT NOT NULL,
  actions_json TEXT NOT NULL,
  stop_processing INTEGER NOT NULL DEFAULT 0 CHECK (stop_processing IN (0, 1)),
  last_run_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (account_link_id) REFERENCES mail_account_links(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mail_rules_owner_enabled_priority
  ON mail_rules (owner_email, enabled, priority);

CREATE TABLE IF NOT EXISTS mail_rule_runs (
  id TEXT PRIMARY KEY,
  rule_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  message_or_thread_id TEXT NOT NULL,
  event_id TEXT,
  status TEXT NOT NULL,
  detail_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  UNIQUE (rule_id, provider, message_or_thread_id),
  FOREIGN KEY (rule_id) REFERENCES mail_rules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mail_audit_events (
  id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  provider TEXT NOT NULL,
  inbox_key TEXT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  detail_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mail_audit_events_owner_created
  ON mail_audit_events (owner_email, created_at DESC);
