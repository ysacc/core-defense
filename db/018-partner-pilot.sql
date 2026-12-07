CREATE TABLE IF NOT EXISTS partner_game_attempts (
  id uuid PRIMARY KEY,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider text NOT NULL,
  game_slug text NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  loaded_at timestamptz,
  early_exit_at timestamptz
);

CREATE INDEX IF NOT EXISTS partner_game_attempts_profile_recent
  ON partner_game_attempts (profile_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS partner_game_attempts_recent
  ON partner_game_attempts (requested_at DESC);
