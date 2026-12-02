CREATE TABLE IF NOT EXISTS wallets (profile_id uuid PRIMARY KEY REFERENCES profiles(id), balance bigint NOT NULL DEFAULT 0 CHECK(balance >= 0), updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS reward_rules (slug text PRIMARY KEY, game_slug text REFERENCES games(slug), credits integer NOT NULL CHECK(credits > 0), enabled boolean NOT NULL DEFAULT false, daily_limit integer NOT NULL DEFAULT 3 CHECK(daily_limit BETWEEN 1 AND 20));

CREATE TABLE IF NOT EXISTS ad_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid NOT NULL REFERENCES profiles(id), rule_slug text NOT NULL REFERENCES reward_rules(slug), provider text NOT NULL, provider_event_id text, state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','verified','rejected','expired')), created_at timestamptz NOT NULL DEFAULT now(), verified_at timestamptz, UNIQUE(provider,provider_event_id));

CREATE TABLE IF NOT EXISTS wallet_transactions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid NOT NULL REFERENCES wallets(profile_id), amount bigint NOT NULL CHECK(amount <> 0), reason text NOT NULL, ad_event_id uuid UNIQUE REFERENCES ad_events(id), created_at timestamptz NOT NULL DEFAULT now());

CREATE INDEX IF NOT EXISTS ad_events_profile_created_idx ON ad_events(profile_id,created_at);

INSERT INTO ad_placements(slug,enabled) VALUES ('home-top',false),('home-sidebar',false),('home-feed',false),('rewarded-game',false) ON CONFLICT DO NOTHING;

INSERT INTO reward_rules(slug,credits,enabled,daily_limit) VALUES ('rewarded-nexus',25,false,3) ON CONFLICT DO NOTHING;
