CREATE TABLE IF NOT EXISTS nexotv_videos (
 slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150),
 platform text NOT NULL CHECK (platform IN ('youtube','tiktok')),
 video_id text NOT NULL,
 published boolean NOT NULL DEFAULT false,
 featured boolean NOT NULL DEFAULT false,
 position integer NOT NULL DEFAULT 0 CHECK (position >= 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(platform,video_id),
 CHECK ((platform='youtube' AND video_id ~ '^[A-Za-z0-9_-]{11}$') OR (platform='tiktok' AND video_id ~ '^[0-9]{10,25}$'))
);
CREATE INDEX IF NOT EXISTS nexotv_public_order ON nexotv_videos (featured DESC, position, created_at DESC) WHERE published;
