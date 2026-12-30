-- Additive and idempotent. No existing catalog or metrics are changed.
CREATE TABLE IF NOT EXISTS roblox_games (
  slug text PRIMARY KEY,
  published boolean NOT NULL DEFAULT true,
  promoted boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO roblox_games(slug,position) VALUES
 ('roblox-rivals-arena',0),('roblox-jardin-mutante',1),('roblox-tsunami-de-comida',2),
 ('roblox-brainrot-egg-heist',3),('roblox-escape-rush',4)
ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS roblox_promotion_events (
  day date NOT NULL DEFAULT current_date,
  view_id uuid NOT NULL,
  game_slug text NOT NULL REFERENCES roblox_games(slug),
  placement text NOT NULL CHECK (placement IN ('district-banner','games-carousel')),
  event text NOT NULL CHECK (event IN ('impression','click')),
  PRIMARY KEY(day,view_id,game_slug,placement,event)
);
CREATE INDEX IF NOT EXISTS roblox_promotion_events_day ON roblox_promotion_events(day);

