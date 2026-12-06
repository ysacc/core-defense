import { api, auth, session } from './auth-client.mjs';

const $ = id => document.getElementById(id);
const accountUrl = new URL(location.href);
const afterLogin = accountUrl.searchParams.get('chess');
const targetGames = new Map([
  ['ajedrez-clasico','/juegos/ajedrez-clasico/'],
  ['tres-en-raya','/juegos/tres-en-raya/'],
  ['cuatro-en-linea','/juegos/cuatro-en-linea/'],
]);
const chessUrl = new URL(targetGames.get(accountUrl.searchParams.get('game')) ?? '/chess-pro/', location.origin);
chessUrl.searchParams.set('mode', 'online');
if (/^(?:[a-fA-F0-9-]{36}|[A-Za-z0-9_-]{12})$/.test(afterLogin ?? '')) chessUrl.searchParams.set('room', afterLogin);
const returnUrl=accountUrl.searchParams.get('daily')==='1'?new URL('/desafio/',location.origin):
  afterLogin!==null?chessUrl:null;
function list(id, values, render) {
  const entries = values.map(value => {
    const li = document.createElement('li');
    render(li, value);
    return li;
  });
  if (!entries.length) {
    const li = document.createElement('li');
    li.textContent = 'Todavía no hay registros.';
    entries.push(li);
  }
  $(id).replaceChildren(...entries);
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

async function refresh() {
  const user = await session();
  $('signed-in').hidden = true;
  $('session-form').hidden = Boolean(user);
  if (!user) return;
  let profile;
  try {
    profile = await api('/me');
  } catch (error) {
    $('session-form').hidden = false;
    throw error;
  }
  $('verification-form').hidden = true;
  $('reset-form').hidden = true;
  $('display-name').value = profile.display_name ?? '';
  $('admin-link').hidden = profile.role !== 'admin';
  $('avatar').textContent = profile.avatar === 'orbit' ? '◉ Avatar Órbita' : '✦ Avatar Nova';
  $('signed-in').hidden = false;
  const [wallet, history, scores, shop, purchases, rules, totals, activity, sessions, mission] = await Promise.all([
    api('/me/wallet'), api('/me/wallet/transactions'), api('/me/scores'),
    api('/shop', { authenticated: false }), api('/me/purchases'), api('/rewards', { authenticated: false }),
    api('/me/wallet/totals'), api('/me/activity'), api('/me/sessions'), api('/me/daily'),
  ]);
  $('balance').textContent = wallet.balance + ' NC';
  $('credit-totals').textContent = totals.earned + ' NC obtenidos · ' + totals.spent + ' NC utilizados';
  $('activity').textContent = 'Nivel ' + activity.level + ' · ' + activity.xp + ' XP · ' + activity.finished + ' sesiones finalizadas';
  list('achievements',activity.achievements,(li,achievement)=>{li.textContent=achievement;});
  list('sessions',sessions,(li,entry)=>{
    li.textContent=entry.game_slug+' · '+new Date(entry.started_at).toLocaleDateString('es')+
      (entry.ended_at ? ' · Finalizada' : ' · Sin cierre');
  });
  $('mission').textContent = mission.claimed ? 'Recompensa diaria acreditada.' : 'Completa el desafío de cálculo mental o registra y finaliza una partida de al menos 10 segundos para recibir '+mission.credits+' NC.';
  $('mission-actions').replaceChildren();
  if(mission.eligible && !mission.claimed)$('mission-actions').append(action('Reclamar recompensa diaria',async()=>{
    await api('/me/daily/claim',{method:'POST'});await refresh();$('status').textContent='Recompensa diaria registrada.';
  }));
  list('history', history, (li, entry) => {
    li.textContent = new Date(entry.created_at).toLocaleDateString('es') + ' · ' +
      (entry.amount.startsWith('-') ? entry.amount : '+' + entry.amount) + ' NC';
  });
  list('scores', scores, (li, score) => {
    li.textContent = score.game_slug + ' · ' + score.score + (score.verified ? ' · Verificada' : ' · Pendiente');
    for (const rule of rules.filter(rule => score.verified && (!rule.game_slug || rule.game_slug === score.game_slug))) {
      li.append(' ', action('Reclamar ' + rule.credits + ' NC', async () => {
        await api('/rewards/' + rule.slug + '/claim', { method: 'POST', body: { scoreId: score.id } });
        await refresh();
        $('status').textContent = 'Recompensa registrada.';
      }));
    }
  });
  const owned = new Set(purchases.map(entry => entry.item_slug));
  $('appearance').replaceChildren(action('Usar Nova',async()=>{
    await api('/me/avatar',{method:'PUT',body:{avatar:'nova'}});await refresh();
  }));
  if(owned.has('avatar-orbit'))$('appearance').append(action('Usar Órbita',async()=>{
    await api('/me/avatar',{method:'PUT',body:{avatar:'orbit'}});await refresh();
  }));
  if(owned.has('theme-violet'))$('appearance').append(action('Usar tema Ultravioleta',()=>{
    localStorage.setItem('nexus-theme',JSON.stringify('violet'));$('status').textContent='Tema aplicado al portal en este dispositivo.';
  }));
  list('inventory',purchases,(li,item)=>{li.textContent=shop.find(product=>product.slug===item.item_slug)?.title ?? item.item_slug;});
  list('items', shop, (li, item) => {
    li.textContent = item.title + ' · ' + item.price + ' NC' + (item.description?' · '+item.description:'');
    if (owned.has(item.slug)) li.append(' · Adquirido');
    else li.append(' ', action('Comprar', async () => {
      await api('/shop/' + item.slug + '/purchase', { method: 'POST' });
      await refresh();
      $('status').textContent = 'Compra registrada.';
    }));
  });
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
      if (returnUrl) { location.assign(returnUrl); return; }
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
    if (returnUrl && await session()) { location.assign(returnUrl); return; }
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
  try { if(JSON.parse(localStorage.getItem('nexus-theme'))==='violet')localStorage.removeItem('nexus-theme'); } catch {}
  await refresh();
});
refresh().catch(error => { $('status').textContent = error.message || 'No se pudo cargar tu cuenta.'; })
  .finally(() => { $('credentials').disabled = false; });
