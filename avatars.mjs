export const avatarNames = { nova: 'Nova', orbit: 'Órbita', comet: 'Cometa',
  pulse: 'Pulso',
  aura: 'Aura',
  zenith: 'Cenit',
  eclipse: 'Eclipse',
  quasar: 'Cuásar',
  prism: 'Prisma',
  ember: 'Ascua',
  glacier: 'Glaciar',
  storm: 'Tormenta',
  solstice: 'Solsticio',
  onyx: 'Ónix',
  coral: 'Coral',
  jade: 'Jade',
  cobalt: 'Cobalto',
  lumen: 'Lumen',
  rune: 'Runa',
  signal: 'Señal',
  vector: 'Vector',
  glyph: 'Glifo',
  halo: 'Halo',
};

export function showAvatar(image, avatar, size = 128) {
  const id = Object.hasOwn(avatarNames, avatar) ? avatar : 'nova';
  image.src = '/art/avatars/' + id + '.webp';
  image.alt = '';
  image.width = size;
  image.height = size;
  return avatarNames[id];
}
