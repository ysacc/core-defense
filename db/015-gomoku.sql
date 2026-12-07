INSERT INTO games (slug, title, description, category, url, published)
VALUES ('gomoku', 'Gomoku', 'Conecta cinco piedras en el mismo dispositivo o en línea.', 'estrategia', '/juegos/gomoku/', true)
ON CONFLICT (slug) DO NOTHING;
