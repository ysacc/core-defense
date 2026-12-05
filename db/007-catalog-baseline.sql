CREATE TABLE IF NOT EXISTS catalog_view_events (
  id uuid PRIMARY KEY,
  day date NOT NULL DEFAULT ((now() AT TIME ZONE 'UTC')::date)
);

CREATE INDEX IF NOT EXISTS catalog_view_events_day ON catalog_view_events(day);
