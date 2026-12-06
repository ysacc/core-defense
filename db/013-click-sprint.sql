INSERT INTO categories (slug,name) VALUES ('arcade','Arcade') ON CONFLICT (slug) DO NOTHING;
INSERT INTO games (slug,title,description,category,url,published) VALUES
  ('click-sprint','Click Sprint','Da todos los clics o toques que puedas en diez segundos y mejora tu récord personal.','arcade','/juegos/click-sprint/',true)
ON CONFLICT (slug) DO NOTHING;
