ALTER TABLE chess_rooms ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;
ALTER TABLE chess_rooms ADD COLUMN IF NOT EXISTS invite_code text;
CREATE UNIQUE INDEX IF NOT EXISTS chess_rooms_invite_code ON chess_rooms(invite_code) WHERE invite_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS chess_rooms_open_lobby ON chess_rooms(game_slug,expires_at DESC)
  WHERE is_public AND black IS NULL;
