CREATE TABLE IF NOT EXISTS district_page_views (
  day date PRIMARY KEY,
  views bigint NOT NULL DEFAULT 0 CHECK (views >= 0)
);
