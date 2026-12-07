INSERT INTO games (slug, title, description, category, url, published) VALUES
  ('ruta-de-carga','Ruta de Carga','Guía un dron entre estaciones antes de agotar su batería.','logica','/juegos/ruta-de-carga/',true),
  ('pulso-orbital','Pulso Orbital','Alinea los pulsos con la ventana de recepción del satélite.','arcade','/juegos/pulso-orbital/',true)
ON CONFLICT (slug) DO NOTHING;
