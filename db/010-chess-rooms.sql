CREATE TABLE IF NOT EXISTS chess_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  white uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  black uuid REFERENCES profiles(id) ON DELETE CASCADE,
  board jsonb NOT NULL,
  turn text NOT NULL DEFAULT 'w' CHECK (turn IN ('w','b')),
  version integer NOT NULL DEFAULT 0,
  last_move jsonb,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  CHECK (white <> black)
);
CREATE INDEX IF NOT EXISTS chess_rooms_host_expiry ON chess_rooms(white,expires_at);
