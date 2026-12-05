CREATE TABLE IF NOT EXISTS daily_monetization_reports (
  day date PRIMARY KEY,
  revenue_cents integer NOT NULL CHECK (revenue_cents BETWEEN 0 AND 100000000),
  cost_cents integer NOT NULL CHECK (cost_cents BETWEEN 0 AND 100000000),
  ad_impressions integer NOT NULL CHECK (ad_impressions BETWEEN 0 AND 100000000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reported_revenue_has_impressions CHECK (ad_impressions > 0 OR revenue_cents = 0)
);
