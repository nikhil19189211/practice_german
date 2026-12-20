-- Migration 0002: Per-word Learned Vocab mastery & resumable queue checkpoints
CREATE TABLE IF NOT EXISTS learned_vocab (
  user_id TEXT NOT NULL,
  vocab_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  level TEXT NOT NULL,
  passive_learned INTEGER NOT NULL DEFAULT 0,
  active_learned INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, vocab_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_learned_vocab_user_unit
  ON learned_vocab (user_id, level, unit_id);

CREATE TABLE IF NOT EXISTS unit_queue_state (
  user_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  module_type TEXT NOT NULL,
  stage TEXT NOT NULL,
  mastered_ids_json TEXT NOT NULL DEFAULT '[]',
  total_count INTEGER NOT NULL DEFAULT 0,
  first_try_correct_count INTEGER NOT NULL DEFAULT 0,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, unit_id, module_type, stage),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
