ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_pilot_skin_check,
  ADD CONSTRAINT profiles_pilot_skin_check CHECK (pilot_skin IN (
    'cadete','neon','solar','polar','selva','magma','espectro','marea','cromo',
    'fontanero','tripulante','demolicion','relampago','mecanico','bosque'
  ));

INSERT INTO shop_items (slug,title,price,published,kind,description) VALUES
  ('pilot-fontanero','Fontanero del caos',20,true,'avatar','Disfraz cómico de porcelana con tanque y una ventosa.'),
  ('pilot-tripulante','Tripulante orbital',25,true,'avatar','Traje naranja con placas blancas y equipo de oxígeno.'),
  ('pilot-demolicion','Demoledor arcade',30,true,'avatar','Protección industrial y un detonador de utilería.'),
  ('pilot-relampago','Corredor relámpago',35,true,'avatar','Equipo turquesa de pista con turbinas y zapatillas amarillas.'),
  ('pilot-mecanico','Mecánico saltarín',40,true,'avatar','Gorra naranja, peto azul petróleo y llave de taller.'),
  ('pilot-bosque','Explorador del bosque',45,true,'avatar','Capucha color musgo y escudo de madera con una hoja.')
ON CONFLICT (slug) DO NOTHING;
