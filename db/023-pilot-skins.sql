ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pilot_skin text NOT NULL DEFAULT 'cadete'
  CHECK (pilot_skin IN ('cadete','neon','solar','polar','selva','magma','espectro','marea','cromo'));

INSERT INTO shop_items (slug,title,price,published,kind,description) VALUES
  ('pilot-neon','Neón nocturno',20,true,'avatar','Traje negro con visor fucsia y circuitos luminosos.'),
  ('pilot-solar','Guardia solar',30,true,'avatar','Armadura dorada con hombreras y núcleo ámbar.'),
  ('pilot-polar','Explorador polar',35,true,'avatar','Abrigo térmico blanco y mochila de expedición.'),
  ('pilot-selva','Ranger jade',40,true,'avatar','Armadura verde con antena larga y visor de rastreo.'),
  ('pilot-magma','Ingeniero magma',45,true,'avatar','Traje térmico naranja con botas reforzadas.'),
  ('pilot-espectro','Espectro violeta',50,true,'avatar','Visor violeta y capa ligera sobre armadura oscura.'),
  ('pilot-marea','Buzo abisal',55,true,'avatar','Escafandra marina y tanque para expediciones profundas.'),
  ('pilot-cromo','Centinela cromo',65,true,'avatar','Exoesqueleto plateado con bandas de luz azul.')
ON CONFLICT (slug) DO NOTHING;
