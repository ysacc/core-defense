CREATE TABLE IF NOT EXISTS direct_selection_config (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  enabled boolean NOT NULL DEFAULT true,
  monetag_weight integer NOT NULL DEFAULT 50 CHECK (monetag_weight BETWEEN 0 AND 100),
  adsterra_weight integer NOT NULL DEFAULT 50 CHECK (adsterra_weight BETWEEN 0 AND 100),
  cooldown_minutes integer NOT NULL DEFAULT 15 CHECK (cooldown_minutes BETWEEN 0 AND 1440),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT direct_selection_weights_total CHECK (monetag_weight + adsterra_weight = 100)
);
INSERT INTO direct_selection_config(singleton) VALUES(true) ON CONFLICT DO NOTHING;
REVOKE ALL ON direct_selection_config FROM PUBLIC;
