export const pilotSkins = {
  cadete: 'Cadete',
  neon: 'Neón nocturno',
  solar: 'Guardia solar',
  polar: 'Explorador polar',
  selva: 'Ranger jade',
  magma: 'Ingeniero magma',
  espectro: 'Espectro violeta',
  marea: 'Buzo abisal',
  cromo: 'Centinela cromo',
  fontanero: 'Fontanero del caos',
  tripulante: 'Tripulante orbital',
  demolicion: 'Demoledor arcade',
  relampago: 'Corredor relámpago',
  mecanico: 'Mecánico saltarín',
  bosque: 'Explorador del bosque',
};

export function showPilot(container, skin) {
  const id = Object.hasOwn(pilotSkins, skin) ? skin : 'cadete';
  const figure = document.createElement('div');
  figure.className = 'pilot-figure';
  figure.dataset.skin = id;
  figure.setAttribute('role','img');
  figure.setAttribute('aria-label','Avatar de cuerpo entero con traje '+pilotSkins[id]);
  for (const part of ['pack','antenna','helmet','torso','arm-left','arm-right','leg-left','leg-right','boot-left','boot-right','prop']) {
    const piece=document.createElement('span');
    piece.className='pilot-'+part;
    piece.setAttribute('aria-hidden','true');
    figure.append(piece);
  }
  container.replaceChildren(figure);
  return pilotSkins[id];
}
