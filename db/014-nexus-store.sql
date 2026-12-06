ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portal_theme text
  CHECK (portal_theme IN ('dark','light','violet','aurora'));
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS chess_skin text NOT NULL DEFAULT 'classic'
  CHECK (chess_skin IN ('classic','ember'));

INSERT INTO shop_items (slug,title,price,published,kind,description) VALUES
  ('avatar-comet','Avatar Cometa',60,true,'avatar','Equipa el emblema Cometa en tu perfil.'),
  ('theme-aurora','Tema Aurora',70,true,'theme','Aplica una paleta verde jade al catálogo desde cualquier dispositivo.'),
  ('skin-chess-ember','Tablero Brasa',55,true,'theme','Cambia los colores de tu tablero en Ajedrez clásico y Chess Pro.'),
  ('click-practice','Entrenamiento de Click Sprint',35,true,'casual','Desbloquea sesiones de práctica de 20 segundos. El entrenamiento no modifica tu récord de clasificación.'),
  ('adfree-display','Nexus sin anuncios',500,true,'badge','Quita los anuncios display del portal al iniciar sesión. Beneficio permanente.')
ON CONFLICT (slug) DO NOTHING;
