import { api, auth, session } from './auth-client.mjs';

const $ = id => document.getElementById(id);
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
  $('session-form').hidden = Boolean(user);
  $('signed-in').hidden = !user;
  if (!user) return;
  $('verification-form').hidden = true;
  const [profile, wallet, history, scores, shop, purchases, rules] = await Promise.all([
    api('/me'), api('/me/wallet'), api('/me/wallet/transactions'), api('/me/scores'),
    api('/shop', { authenticated: false }), api('/me/purchases'), api('/rewards', { authenticated: false }),
  ]);
  $('display-name').value = profile.display_name ?? '';
  $('balance').textContent = wallet.balance + ' NC';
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
  list('items', shop, (li, item) => {
    li.textContent = item.title + ' · ' + item.price + ' NC';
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
      throw new Error('No se pudo acceder. Revisa los datos de tu cuenta.');
    }
    $('session-form').reset();
    await refresh();
    if (!$('session-form').hidden) {
      $('verification-form').elements.email.value = email;
      $('verification-form').hidden = false;
      $('status').textContent = 'Introduce el código que recibiste por correo.';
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
$('profile-form').onsubmit = event => {
  event.preventDefault();
  const displayName = $('display-name').value.trim();
  if (!displayName) return;
  run(event.submitter, async () => {
    await api('/me', { method: 'PATCH', body: { displayName } });
    $('status').textContent = 'Nombre guardado.';
  });
};
$('sign-out').onclick = () => run($('sign-out'), async () => {
  if ((await auth.signOut()).error) throw new Error('No se pudo cerrar la sesión.');
  await refresh();
});
refresh().catch(() => { $('status').textContent = 'No se pudo cargar tu cuenta.'; })
  .finally(() => { $('credentials').disabled = false; });
