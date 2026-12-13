import { districtOrigins, homeOrigin, serviceOrigin } from '../../../backend/portal/district-sites.mjs';

function context(request) {
  const origin = request.headers.get('origin');
  const allowed = origin ? districtOrigins.has(origin) : request.method === 'GET';
  const headers = new Headers({'Cache-Control':'private, no-store', Vary:'Origin'});
  if (origin && allowed) {
    headers.set('Access-Control-Allow-Origin',origin);
    headers.set('Access-Control-Allow-Credentials','true');
  }
  return {allowed, headers};
}

export function OPTIONS(request) {
  const {allowed, headers} = context(request);
  if (!allowed) return new Response(null,{status:403,headers});
  headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers','Content-Type');
  return new Response(null,{status:204,headers});
}

async function session(request) {
  const {allowed, headers} = context(request);
  if (!allowed) return new Response(null,{status:403,headers});
  const logout = request.method === 'POST';
  const cookie = (request.headers.get('cookie') ?? '').split(';').map(value=>value.trim())
    .filter(value=>/^__Secure-neon-auth\.[^=;\s]+=/.test(value)).join('; ');
  if (!cookie) return Response.json({signedIn:false},{headers});
  try {
    const endpoint = logout ? '/identity/sign-out' : '/identity/get-session';
    const response = await fetch(serviceOrigin+endpoint,{
      method:request.method, redirect:'error', cache:'no-store', signal:AbortSignal.timeout(8000),
      headers:logout ? {origin:homeOrigin,cookie,'content-type':'application/json'} : {origin:homeOrigin,cookie},
      body:logout ? '{}' : undefined,
    });
    if (response.status === 401 && !logout) return Response.json({signedIn:false},{headers});
    if (!response.ok) return new Response(null,{status:502,headers});
    for (const value of response.headers.getSetCookie()) {
      if (value.startsWith('__Secure-neon-auth.')) headers.append('Set-Cookie',value);
    }
    if (logout) return Response.json({signedIn:false},{headers});
    const result = await response.json();
    const record = result?.data ?? result;
    return Response.json({signedIn:Boolean(record?.user?.id && record?.session?.id)},{headers});
  } catch {
    return new Response(null,{status:502,headers});
  }
}

export const GET = session;
export const POST = session;
