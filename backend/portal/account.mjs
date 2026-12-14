import { showPilot } from '../../pilot.mjs';
import { api, auth, session } from './auth-client.mjs';
import { avatarNames, showAvatar } from '../../avatars.mjs';
import games from '../../catalog-data.mjs';

const $ = id => document.getElementById(id);
const accountUrl = new URL(location.href);
const gameOrigin = ['nexodistrito.lat','games.nexodistrito.lat'].includes(location.hostname) ? 'https://games.nexodistrito.lat' : location.origin;
if (gameOrigin !== location.origin) {
  for (const link of document.querySelectorAll('a[href^="/tienda/"], a[href^="/desafio/"]')) {
    link.href = new URL(link.getAttribute('href'),gameOrigin).href;
  }
}
const afterLogin = accountUrl.searchParams.get('chess');
const returnOrigins = new Set([
  'https://nexodistrito.lat',
  'https://games.nexodistrito.lat',
  'https://anime.nexodistrito.lat',
  'https://manga.nexodistrito.lat',
  'https://news.nexodistrito.lat',
  'https://wikigames.nexodistrito.lat',
]);
function safeReturnUrl(value) {
  if (!value) return null;
  try {
    const target = new URL(value,location.origin);
    const localDevelopment = ['localhost','127.0.0.1'].includes(location.hostname) &&
      target.protocol === 'http:' && ['localhost','127.0.0.1'].includes(target.hostname);
    if (/^\/(?:api|identity|cuenta)(?:\/|$)/i.test(target.pathname) || target.username || target.password ||
        (!returnOrigins.has(target.origin) && !localDevelopment) ||
        (target.protocol !== 'https:' && !localDevelopment)) return null;
    return target.href;
  } catch {
    return null;
  }
}
const targetGames = new Map([
  ['ajedrez-clasico','/juegos/ajedrez-clasico/'],
  ['tres-en-raya','/juegos/tres-en-raya/'],
  ['zombie-siege','/zombie-siege/'],
  ['gomoku','/juegos/gomoku/'],
  ['cuatro-en-linea','/juegos/cuatro-en-linea/'],
]);
const chessUrl = new URL(targetGames.get(accountUrl.searchParams.get('game')) ?? '/chess-pro/', gameOrigin);
chessUrl.searchParams.set('mode', 'online');
if (/^(?:[a-fA-F0-9-]{36}|[A-Za-z0-9_-]{12})$/.test(afterLogin ?? '')) chessUrl.searchParams.set('room', afterLogin);
const localReturnUrl=accountUrl.searchParams.get('daily')==='1'?new URL('/desafio/',gameOrigin):
  accountUrl.searchParams.get('store')==='1'?new URL('/tienda/',gameOrigin):afterLogin!==null?chessUrl:null;
const returnUrl=accountUrl.searchParams.has('returnTo')
  ? safeReturnUrl(accountUrl.searchParams.get('returnTo')) : localReturnUrl;
async function returnToSite() {
  if (!returnUrl) return false;
  if (new URL(returnUrl).origin !== location.origin && ['nexodistrito.lat','games.nexodistrito.lat'].includes(location.hostname)) {
    const response = await fetch('/identity/get-session?shareSession=1',{
      cache:'no-store', credentials:'same-origin', headers:{accept:'application/json'},
    });
    if (!response.ok) throw new Error('No se pudo compartir la sesión. Inténtalo de nuevo.');
    const body = await response.json();
    if (!(body?.data ?? body)?.user) return false;
  }
  location.assign(returnUrl);
  return true;
}
const gameTitles = new Map(games.map(game => {
  const slug = game.url.split('/').filter(segment => segment && segment !== '.').at(-1);
  return [slug.replace(/\.html$/, ''), game.title];
}));
const formatNumber = new Intl.NumberFormat('es');
const formatDate = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone:'America/Lima' });
const gameTitle = slug => gameTitles.get(slug) ?? slug.replaceAll('-', ' ');
function row(li, label, detail, emphasis = false) {
  const title = document.createElement(emphasis ? 'strong' : 'span');
  const meta = document.createElement('small');
  title.textContent = label;
  meta.textContent = detail;
  li.append(title, meta);
}
function list(id, values, render, emptyText) {
  const entries = values.map(value => {
    const li = document.createElement('li');
    render(li, value);
    return li;
  });
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'account-empty';
    li.textContent = emptyText ?? ({history:'Aún no tienes movimientos.',scores:'Aún no has enviado puntuaciones.',inventory:'Aún no tienes artículos.',achievements:'Todavía no has desbloqueado logros.',sessions:'Aún no tienes partidas registradas.'}[id] || 'Sin actividad.');
    entries.push(li);
  }
  $(id).replaceChildren(...entries);
}

function recentActivity(id, values, dateKey, stateOf, render) {
  const now = Date.now();
  const cutoff = now - 72 * 60 * 60 * 1000;
  const recent = values.map(entry => ({entry, time:Date.parse(entry[dateKey])}))
    .filter(({time}) => time >= cutoff && time <= now)
    .sort((a,b) => b.time - a.time);
  const latest = new Map();
  for (const {entry} of recent) if (!latest.has(entry.game_slug)) latest.set(entry.game_slug, entry);
  const game = $(id+'-game'), state = $(id+'-state');
  const selected = game.value;
  game.replaceChildren(new Option('Todos los juegos',''), ...[...latest.keys()]
    .sort((a,b) => gameTitle(a).localeCompare(gameTitle(b),'es'))
    .map(slug => new Option(gameTitle(slug),slug)));
  game.value = latest.has(selected) ? selected : '';
  function update() {
    const filtered = [...latest.values()].filter(entry =>
      (!game.value || entry.game_slug === game.value) && (!state.value || stateOf(entry) === state.value));
    $(id+'-count').textContent = String(filtered.length);
    list(id, filtered, render, latest.size ? 'No hay resultados para estos filtros.' : 'Sin actividad en los últimos 3 días.');
  }
  game.onchange = state.onchange = update;
  update();
}

function action(label, operation) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = () => run(button, operation);
  return button;
}

async function run(button, operation) {
  button.disabled = true;
  $('status').textContent = '';
  try {
    await operation();
  } catch (error) {
    $('status').textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

const avatarDialog = $('avatar-dialog');
let equippedAvatar = 'nova';
let selectedAvatar = 'nova';
let ownedAvatars = new Set();
let savingAvatar = false;

function updateAvatar(avatar) {
  equippedAvatar = Object.hasOwn(avatarNames, avatar) ? avatar : 'nova';
  $('avatar').textContent = showAvatar($('avatar-image'), equippedAvatar, 56);
}

function previewAvatar(avatar) {
  selectedAvatar = avatar;
  const equipped = avatar === equippedAvatar;
  const owned = avatar === 'nova' || ownedAvatars.has('avatar-' + avatar);
  $('avatar-name').textContent = showAvatar($('avatar-preview'), avatar);
  $('avatar-state').textContent = equipped ? 'Equipado' : owned ? 'En tu colección' : 'Disponible en Nexus Store';
  $('equip-avatar').hidden = !owned && !equipped;
  $('equip-avatar').disabled = equipped || savingAvatar;
  $('equip-avatar').textContent = equipped ? 'Avatar equipado' : savingAvatar ? 'Equipando…' : 'Equipar avatar';
  $('shop-avatars').hidden = owned || equipped;
  for (const button of $('avatar-options').children) {
    button.setAttribute('aria-pressed', String(button.dataset.avatar === avatar));
    button.disabled = savingAvatar;
  }
}

for (const [avatar, name] of Object.entries(avatarNames)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.avatar = avatar;
  const portrait = document.createElement('img');
  showAvatar(portrait, avatar, 64);
  button.append(portrait, name);
  button.onclick = () => {
    $('avatar-feedback').textContent = '';
    previewAvatar(avatar);
  };
  $('avatar-options').append(button);
}

$('change-avatar').onclick = () => {
  $('avatar-feedback').textContent = '';
  previewAvatar(equippedAvatar);
  avatarDialog.showModal();
};

$('equip-avatar').onclick = async () => {
  if (savingAvatar) return;
  savingAvatar = true;
  $('avatar-feedback').textContent = '';
  previewAvatar(selectedAvatar);
  try {
    const updated = await api('/me/avatar', { method: 'PUT', body: { avatar: selectedAvatar } });
    updateAvatar(updated.avatar);
    $('avatar-feedback').textContent = avatarNames[equippedAvatar] + ' equipado.';
  } catch (error) {
    $('avatar-feedback').textContent = error.message || 'No se pudo equipar el avatar.';
  } finally {
    savingAvatar = false;
    previewAvatar(selectedAvatar);
    if (avatarDialog.open) $('avatar-options').querySelector('[aria-pressed="true"]').focus();
  }
};

async function refresh() {
  const user = await session();
  $('session-form').hidden = Boolean(user);
  if (!user) {
    $('signed-in').hidden = true;
    return;
  }
  let profile;
  try {
    profile = await api('/me');
  } catch (error) {
    $('signed-in').hidden = true;
    $('session-form').hidden = false;
    throw error;
  }
  $('verification-form').hidden = true;
  $('reset-form').hidden = true;
  $('display-name').value = profile.display_name ?? '';
  $('admin-link').hidden = profile.role !== 'admin';
  ownedAvatars = new Set();
  updateAvatar(profile.avatar);
  $('account-pilot-name').textContent=showPilot($('account-pilot'),profile.pilot_skin);
  $('signed-in').hidden = false;
  const [wallet, history, scores, shop, purchases, rules, totals, activity, sessions, mission] = await Promise.all([
    api('/me/wallet'), api('/me/wallet/transactions'), api('/me/scores?view=recent-games'),
    api('/shop', { authenticated: false }), api('/me/purchases').then(items => {
      ownedAvatars = new Set(items.map(item => item.item_slug));
      if (avatarDialog.open) previewAvatar(selectedAvatar);
      return items;
    }), api('/rewards', { authenticated: false }),
    api('/me/wallet/totals'), api('/me/activity'), api('/me/sessions?view=recent-games'), api('/me/daily'),
  ]);
  $('balance').textContent = formatNumber.format(wallet.balance) + ' NC';
  $('credit-totals').textContent = formatNumber.format(totals.earned) + ' NC obtenidos · ' + formatNumber.format(totals.spent) + ' NC utilizados';
  $('activity-level').textContent = formatNumber.format(activity.level);
  $('activity-xp').textContent = formatNumber.format(activity.xp) + ' XP';
  $('activity-finished').textContent = formatNumber.format(activity.finished);
  list('achievements', activity.achievements, (li, achievement) => { li.textContent = achievement; });
  recentActivity('sessions', sessions, 'started_at', entry => entry.ended_at ? 'finished' : 'open', (li, entry) => {
    const state = entry.ended_at ? 'Finalizada' : 'Sin cierre';
    row(li, gameTitle(entry.game_slug), formatDate.format(new Date(entry.started_at)) + ' · ' + state, true);
  });
  $('mission-reward').textContent = formatNumber.format(mission.credits) + ' NC';
  $('mission-reward').hidden = mission.claimed;
  $('mission').textContent = mission.claimed ? 'Recompensa diaria acreditada.' :
    'Finaliza una partida de al menos 10 segundos para reclamar este bono.';
  $('mission-actions').replaceChildren();
  if(mission.eligible && !mission.claimed)$('mission-actions').append(action('Reclamar recompensa diaria',async()=>{
    await api('/me/daily/claim',{method:'POST'});await refresh();$('status').textContent='Recompensa diaria registrada.';
  }));
  list('history', history, (li, entry) => {
    const amount = formatNumber.format(entry.amount);
    const gain = Number(entry.amount) > 0;
    row(li, (gain ? '+' : '') + amount + ' NC', formatDate.format(new Date(entry.created_at)), true);
    if (gain) li.firstElementChild.classList.add('account-gain');
  });
  recentActivity('scores', scores, 'created_at', score => score.verified ? 'verified' : 'pending', (li, score) => {
    row(li, gameTitle(score.game_slug), formatNumber.format(score.score) + ' pts · ' +
      (score.verified ? 'Verificada' : 'En revisión') + ' · ' + formatDate.format(new Date(score.created_at)), true);
    for (const rule of rules.filter(rule => score.verified && (!rule.game_slug || rule.game_slug === score.game_slug))) {
      li.append(' ', action('Reclamar ' + rule.credits + ' NC', async () => {
        await api('/rewards/' + rule.slug + '/claim', { method: 'POST', body: { scoreId: score.id } });
        await refresh();
        $('status').textContent = 'Recompensa registrada.';
      }));
    }
  });
  list('inventory',purchases,(li,item)=>{li.textContent=shop.find(product=>product.slug===item.item_slug)?.title ?? item.item_slug;});

}

$('session-form').onsubmit = event => {
  event.preventDefault();
  const { submitter } = event;
  const form = new FormData(event.currentTarget);
  run(submitter, async () => {
    const email = form.get('email');
    const password = form.get('password');
    const result = submitter.value === 'register'
      ? await auth.signUp.email({ name: email.split('@')[0], email, password, callbackURL: location.href })
      : await auth.signIn.email({ email, password });
    if (result.error && result.error.code !== 'EMAIL_NOT_VERIFIED') {
      const status = Number(result.error.status);
      throw new Error(status >= 500 || !status
        ? 'El servicio de inicio de sesión no respondió. Inténtalo de nuevo.'
        : status === 429 ? 'Demasiados intentos. Espera antes de volver a intentarlo.'
        : 'No se pudo acceder. Revisa los datos de tu cuenta.');
    }
    const user = await session();
    if (user) {
      $('session-form').reset();
      if (await returnToSite()) return;
      await refresh();
    } else if (submitter.value === 'register' || result.error?.code === 'EMAIL_NOT_VERIFIED') {
      $('verification-form').elements.email.value = email;
      $('verification-form').hidden = false;
      $('status').textContent = 'Introduce el código que recibiste por correo.';
    } else {
      throw new Error('No se pudo conservar la sesión. Comprueba que el navegador permita cookies de este sitio e inténtalo de nuevo.');
    }
  });
};
$('verification-form').onsubmit = event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  run(event.submitter, async () => {
    const result = await auth.emailOtp.verifyEmail({ email: form.get('email'), otp: form.get('otp') });
    if (result.error) throw new Error('El código no es válido o ha caducado.');
    $('verification-form').reset();
    $('verification-form').hidden = true;
    if (returnUrl && await session() && await returnToSite()) return;
    await refresh();
    if (!$('session-form').hidden) $('status').textContent = 'Correo confirmado. Ya puedes iniciar sesión.';
  });
};
$('resend-code').onclick = () => run($('resend-code'), async () => {
  const email = $('verification-form').elements.email;
  if (!email.reportValidity()) return;
  const result = await auth.emailOtp.sendVerificationOtp({ email: email.value, type: 'email-verification' });
  if (result.error) throw new Error('No se pudo reenviar el código.');
  $('status').textContent = 'Código reenviado.';
});
$('show-reset').onclick=()=>{
  const form=$('reset-form');
  form.hidden=!form.hidden;
  if(!form.hidden){form.elements.email.value=$('session-form').elements.email.value;form.elements.email.focus();}
};
$('request-reset').onclick=()=>run($('request-reset'),async()=>{
  const email=$('reset-form').elements.email;
  if(!email.reportValidity())return;
  const result=await auth.emailOtp.sendVerificationOtp({email:email.value,type:'forget-password'});
  if(result.error && Number(result.error.status)>=500)throw new Error('El servicio de recuperación no está disponible.');
  $('status').textContent='Si existe una cuenta para ese correo, recibirás un código.';
});
$('reset-form').onsubmit=event=>{
  event.preventDefault();
  const values=new FormData(event.currentTarget);
  run(event.submitter,async()=>{
    const result=await auth.emailOtp.resetPassword({email:values.get('email'),otp:values.get('otp'),password:values.get('password')});
    if(result.error)throw new Error('No se pudo cambiar la contraseña. Comprueba el código.');
    $('reset-form').reset();$('reset-form').hidden=true;
    $('status').textContent='Contraseña actualizada. Ya puedes iniciar sesión.';
  });
};
$('profile-form').onsubmit = event => {
  event.preventDefault();
  const displayName = $('display-name').value.trim();
  if (!displayName) return;
  run(event.submitter, async () => {
    const profile = await api('/me', { method: 'PATCH', body: { displayName } });
    $('display-name').value = profile.display_name;
    $('status').textContent = 'Nombre guardado.';
  });
};
$('sign-out').onclick = () => run($('sign-out'), async () => {
  if ((await auth.signOut()).error) throw new Error('No se pudo cerrar la sesión.');
  try { if(['violet','aurora'].includes(JSON.parse(localStorage.getItem('nexus-theme'))))localStorage.removeItem('nexus-theme'); } catch {}
  await refresh();
});
async function initialize() {
  if(returnUrl && await session() && await returnToSite())return;
  await refresh();
}
initialize().catch(error => { $('status').textContent = error.message || 'No se pudo cargar tu cuenta.'; })
  .finally(() => { $('credentials').disabled = false; });
