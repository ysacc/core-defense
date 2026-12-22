-- Anonymous, one random identifier per visible page, never linked to a profile.
CREATE TABLE IF NOT EXISTS game_traffic_events (
 id uuid PRIMARY KEY,
 provider text NOT NULL,
 game_slug text NOT NULL,
 viewed_at timestamptz NOT NULL DEFAULT now(),
 frame_requested_at timestamptz,
 frame_loaded_at timestamptz,
 load_clicked_at timestamptz,
 CONSTRAINT game_traffic_frame_order CHECK (frame_loaded_at IS NULL OR frame_requested_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS game_traffic_recent ON game_traffic_events(viewed_at DESC);
REVOKE ALL ON game_traffic_events FROM PUBLIC;
