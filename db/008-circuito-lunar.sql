INSERT INTO categories (slug,name) VALUES ('logica','Lógica')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO games (slug,title,description,category,url,published)
VALUES (
  'circuito-lunar',
  'Circuito Lunar',
  'Apaga las luces del tablero. Completa el reto diario o practica en tres tamaños.',
  'logica',
  '/juegos/circuito-lunar/',
  true
)
ON CONFLICT (slug) DO NOTHING;
