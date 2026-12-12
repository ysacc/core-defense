import { createAuthClient } from '@neon/auth';

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const authUrl = (local && process.env.PUBLIC_NEON_AUTH_URL) || new URL('/identity', location.origin).href;
export const auth = createAuthClient(authUrl);

export async function session() {
  const { data, error } = await auth.getSession();
  if (Number(error?.status) === 401) return null;
  if (error) throw new Error('No se pudo consultar la sesión. Inténtalo de nuevo.');
  return data?.user ?? null;
}

let pendingToken;
function requestToken() {
  // The Neon adapter otherwise reuses the cached get-session response for /token.
  pendingToken ??= auth.token({ fetchOptions: { headers: { 'X-Force-Fetch': 'true' } } })
    .finally(() => { pendingToken = undefined; });
  return pendingToken;
}

export async function api(path, { method = 'GET', body, authenticated = true, keepalive = false } = {}) {
  const headers = {};
  if (authenticated) {
    const { data, error } = await requestToken();
    if (error || !data?.token) {
      throw Object.assign(new Error('Inicia sesión para continuar.'), { status: 401 });
    }
    headers.Authorization = 'Bearer ' + data.token;
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api' + path, { method, headers, body: JSON.stringify(body), keepalive });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) {
    const errors = {
      insufficient_credits: 'Tu saldo no alcanza para esta compra.',
      daily_reward_limit: 'Alcanzaste el límite diario de recompensas.',
      reward_not_eligible: 'Esta puntuación aún no cumple los requisitos de la recompensa.',
    };
    const error = new Error(errors[data.error] ?? ({
      item_required:'Compra este artículo antes de usarlo.',
      ads_pass_unavailable:'El beneficio estará disponible cuando se activen los anuncios del portal.',
      invalid_token:'Tu sesión no se pudo validar. Vuelve a iniciar sesión.',
      shrinkme_invalid_destination:'Ingresa una URL pública HTTPS de destino.',
      shrinkme_permission_required:'Confirma que puedes monetizar el enlace de terceros.',
      shrinkme_not_configured:'Configura el token de ShrinkMe en el backend.',
      shrinkme_provider_error:'ShrinkMe no devolvió un enlace válido. Revisa el acceso al proveedor.',
      identity_provider_unavailable:'El servicio de inicio de sesión no está disponible. Inténtalo de nuevo.',
      progress_version_conflict:'El progreso cambió en otro dispositivo. Recarga antes de guardar.',
      daily_challenge_expired:'Cambió el día del desafío. Recarga para resolver el nuevo.',
      daily_challenge_incorrect:'Las diez respuestas deben ser correctas para recibir la recompensa.',
      daily_not_eligible:'Termina una sesión antes de reclamar tu recompensa.',
      score_limit:'Espera un minuto antes de enviar otra puntuación.',
      display_locked:'El piloto está bloqueado en el servidor. Puedes guardar los datos de la ubicación con el anuncio apagado.',
      invalid_display_placement:'El piloto solo admite la ubicación dentro del catálogo. Usa adsense con un ID de bloque numérico o adsterra con el identificador banner.',
      invalid_report_day:'Elige una fecha válida que no sea futura.',
      impressions_required:'Indica las impresiones reportadas cuando ingreses ingresos.',
      chess_room_not_found:'La sala no existe, venció o no tienes acceso.',
      chess_room_full:'La sala ya tiene dos jugadores.',
      chess_turn_conflict:'La partida cambió. Espera a que el tablero se actualice.',
      chess_illegal_move:'Ese movimiento no es legal.',
      chess_room_limit:'Ya tienes tres salas activas. Las salas vencen en 24 horas.',
      session_limit:'Espera un momento antes de registrar otra partida.',
    }[data.error] ?? 'No se pudo completar la solicitud.'));
    error.status = response.status;
    error.code = data.error;
    throw error;
  }
  return data;
}
