const code = location.pathname.split('/')[2];
const pages = new Map([
  ['chess-pro','/chess-pro/'],
  ['ajedrez-clasico','/juegos/ajedrez-clasico/'],
  ['tres-en-raya','/juegos/tres-en-raya/'],
  ['zombie-siege','/zombie-siege/'],
  ['gomoku','/juegos/gomoku/'],
  ['cuatro-en-linea','/juegos/cuatro-en-linea/'],
]);
try {
  if(!/^[A-Za-z0-9_-]{12}$/.test(code ?? '')) throw new Error();
  const response = await fetch('/api/multiplayer/invites/'+code,{cache:'no-store'});
  if(!response.ok) throw new Error();
  const {game} = await response.json();
  const page = pages.get(game);
  if(!page) throw new Error();
  location.replace(page+'?room='+code);
}catch{
  document.querySelector('#invite-status').textContent='No pudimos abrir esta invitación. Revisa el enlace o pide uno nuevo.';
}
