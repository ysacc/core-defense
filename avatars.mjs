export const avatarNames = { nova: 'Nova', orbit: 'Órbita', comet: 'Cometa' };

export function showAvatar(image, avatar, size = 128) {
  const id = Object.hasOwn(avatarNames, avatar) ? avatar : 'nova';
  image.src = '/art/avatars/' + id + '.webp';
  image.alt = '';
  image.width = size;
  image.height = size;
  return avatarNames[id];
}
