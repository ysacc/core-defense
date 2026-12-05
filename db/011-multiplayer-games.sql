ALTER TABLE chess_rooms ADD COLUMN IF NOT EXISTS game_slug text NOT NULL DEFAULT 'chess-pro';

INSERT INTO categories (slug,name) VALUES ('estrategia','Estrategia') ON CONFLICT (slug) DO NOTHING;
INSERT INTO games (slug,title,description,category,url,published) VALUES
  ('ajedrez-clasico','Ajedrez clásico','Ajedrez con reglas clásicas contra la IA, en local o en línea.','estrategia','/juegos/ajedrez-clasico/',true),
  ('cuatro-en-linea','Cuatro en Línea','Conecta cuatro fichas en el mismo dispositivo o en una sala en línea.','estrategia','/juegos/cuatro-en-linea/',true)
ON CONFLICT (slug) DO NOTHING;
