CREATE INDEX IF NOT EXISTS leaderboard_profile_recent ON leaderboards (profile_id, created_at DESC);
