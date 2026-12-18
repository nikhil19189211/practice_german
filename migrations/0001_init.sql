-- Migration 0001: Initial schema for GoetheMeister on Cloudflare D1
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  streak_count INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  daily_goal_xp INTEGER NOT NULL DEFAULT 150,
  daily_xp_earned INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS module_progress (
  user_id TEXT NOT NULL,
  level TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  module_type TEXT NOT NULL,
  tier TEXT NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  passed INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, level, topic_id, module_type, tier),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_module_progress_user_level
  ON module_progress (user_id, level, topic_id);

CREATE TABLE IF NOT EXISTS weak_items (
  user_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  level TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  module_type TEXT NOT NULL,
  prompt_text TEXT NOT NULL,
  expected_answer TEXT NOT NULL,
  miss_count INTEGER NOT NULL DEFAULT 1,
  resolved INTEGER NOT NULL DEFAULT 0,
  last_missed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, item_key),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_weak_items_user_active
  ON weak_items (user_id, resolved, last_missed_at);

CREATE TABLE IF NOT EXISTS achievements (
  user_id TEXT NOT NULL,
  badge_id TEXT NOT NULL,
  unlocked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
