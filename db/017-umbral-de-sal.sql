INSERT INTO games (slug,title,description,category,url,published)
VALUES ('umbral-de-sal','Umbral de Sal','Combate por turnos, recupera fragmentos y escapa de cinco sectores inundados.','estrategia','/juegos/umbral-de-sal/',true)
ON CONFLICT (slug) DO NOTHING;
