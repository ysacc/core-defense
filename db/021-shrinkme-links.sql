CREATE TABLE IF NOT EXISTS shrinkme_links (
  resource_slug text PRIMARY KEY,
  short_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO shrinkme_links(resource_slug, short_url)
VALUES ('frecuencia-cero-mp4', 'https://shrinki.cc/GnDXIma')
ON CONFLICT (resource_slug) DO NOTHING;
