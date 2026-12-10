import { api, session } from '/nexus-auth.mjs';

const board = document.querySelector('#missions');
const status = document.querySelector('#mission-status');
const login = document.querySelector('#mission-login');
const refresh = document.querySelector('#mission-refresh');
let loading = false;

async function update() {
  if(loading)return;
  loading = true;
  refresh.hidden = true;
  try {
    const signedIn = Boolean(await session());
    const {day, missions} = await api(signedIn ? '/me/daily/missions' : '/daily/missions',{authenticated:signedIn});
    const cards = missions.map(mission=>{
      const card = document.createElement('article');
      card.className = 'hub-panel mission-card';
      const image = document.createElement('img');
      image.src = '/art/' + mission.game + '.webp';
      image.alt = '';
      image.width = 320;
      image.height = 180;
      const name = document.createElement('h2');
      name.textContent = mission.title;
      const objective = document.createElement('p');
      objective.textContent = 'Supera tu récord personal y consigue una marca verificada de ' + mission.score + ' o más.';
      const progress = document.createElement('p');
      progress.textContent = mission.credited ? 'Recompensa acreditada · +' + mission.credits + ' NC'
        : (signedIn ? (mission.progress ?? 0) + ' / ' + mission.score + ' · ' : '') + mission.credits + ' NC';
      const play = document.createElement('a');
      play.className = 'hub-link';
      play.href = '/juegos/' + mission.game + '/';
      play.textContent = 'Jugar';
      card.append(image,name,objective,progress,play);
      return card;
    });
    board.replaceChildren(...cards);
    login.hidden = signedIn;
    status.textContent = 'Misiones del ' + day + ' · Se renuevan a las 00:00 UTC.';
  } catch {
    status.textContent = 'No se pudo cargar el tablero de misiones.';
    refresh.hidden = false;
  } finally {
    loading = false;
  }
}

refresh.addEventListener('click',update);
window.addEventListener('pageshow',update);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void update();});
void update();
