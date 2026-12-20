-- Migration 0005: Mutual friend requests (pending -> accepted)
ALTER TABLE friendships ADD COLUMN status TEXT NOT NULL DEFAULT 'accepted';

CREATE INDEX IF NOT EXISTS idx_friendships_friend_status
  ON friendships (friend_id, status);

CREATE INDEX IF NOT EXISTS idx_friendships_user_status
  ON friendships (user_id, status);
