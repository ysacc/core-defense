CREATE TABLE IF NOT EXISTS shrinkme_resources (
  slug text PRIMARY KEY,
  title text NOT NULL,
  destination text NOT NULL UNIQUE,
  edition text NOT NULL CHECK (edition IN ('anime','manga','other')),
  ownership text NOT NULL CHECK (ownership IN ('own','third-party')),
  created_at timestamptz NOT NULL DEFAULT now()
);
