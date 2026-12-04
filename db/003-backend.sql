CREATE TABLE IF NOT EXISTS game_progress (
  profile_id uuid REFERENCES profiles(id),
  game_slug text REFERENCES games(slug),
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, game_slug)
);

CREATE TABLE IF NOT EXISTS shop_items (
  slug text PRIMARY KEY,
  title text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  published boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS shop_purchases (
  profile_id uuid REFERENCES wallets(profile_id),
  item_slug text REFERENCES shop_items(slug),
  transaction_id uuid NOT NULL UNIQUE REFERENCES wallet_transactions(id),
  PRIMARY KEY (profile_id, item_slug)
);

ALTER TABLE reward_rules ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'ad'
  CHECK (source IN ('ad', 'verified_score'));

CREATE TABLE IF NOT EXISTS score_reward_claims (
  profile_id uuid NOT NULL REFERENCES wallets(profile_id),
  rule_slug text NOT NULL REFERENCES reward_rules(slug),
  score_id bigint REFERENCES leaderboards(id),
  claimed_day date NOT NULL,
  transaction_id uuid NOT NULL UNIQUE REFERENCES wallet_transactions(id),
  PRIMARY KEY (rule_slug, score_id)
);

CREATE INDEX IF NOT EXISTS score_reward_daily ON score_reward_claims
  (profile_id, rule_slug, claimed_day);

CREATE INDEX IF NOT EXISTS verified_leaderboard ON leaderboards
  (game_slug, score DESC, id) WHERE verified;

CREATE INDEX IF NOT EXISTS wallet_history ON wallet_transactions
  (profile_id, created_at DESC, id DESC);

INSERT INTO reward_rules (slug, credits, enabled, daily_limit, source)
VALUES ('verified-score', 25, true, 3, 'verified_score')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO shop_items (slug, title, price, published)
VALUES ('nexus-pioneer', 'Insignia pionera Nexus', 25, true)
ON CONFLICT (slug) DO NOTHING;
