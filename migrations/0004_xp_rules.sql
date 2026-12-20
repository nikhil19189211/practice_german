-- Migration 0004: Track mastered translation sentence IDs for one-time 2 XP rewards
CREATE TABLE IF NOT EXISTS mastered_translations (
  user_id TEXT NOT NULL,
  sentence_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, sentence_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mastered_translations_user_unit
  ON mastered_translations (user_id, unit_id, tier);
