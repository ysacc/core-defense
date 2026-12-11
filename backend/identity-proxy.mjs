const actions = new Map([
  ['get-session','GET'], ['token','GET'], ['sign-in/email','POST'],
  ['sign-up/email','POST'], ['sign-out','POST'],
  ['email-otp/send-verification-otp','POST'], ['email-otp/verify-email','POST'],
  ['email-otp/reset-password','POST'],
]);
const noStore = 'private, no-store';
const productionOrigins = new Set([
  'https://nexodistrito.lat',
  'https://games.nexodistrito.lat',
  'https://anime.nexodistrito.lat',
  'https://manga.nexodistrito.lat',
  'https://news.nexodistrito.lat',
  'https://wikigames.nexodistrito.lat',
]);
const origins = new Set([...productionOrigins,'https://core-defense-pied.vercel.app',
  'https://core-defense-ysaccs-projects-8e767a4b.vercel.app']);
const isLocalOrigin = value => {
  try {
    const url = new URL(value);
    return url.origin === value && url.protocol === 'http:' &&
      ['localhost','127.0.0.1'].includes(url.hostname);
  } catch {
    return false;
  }
};
const fail = (status, error) => Response.json({error}, {status,headers:{'cache-control':noStore}});

export function identityProxy(authUrl, appOrigin, requestUpstream=fetch) {
  const provider = new URL(authUrl);
  const localDevelopment = isLocalOrigin(appOrigin);
  return async (request, payload) => {
    const url = new URL(request.url);
    const action = url.pathname.slice('/identity/'.length);
    if(actions.get(action)!==request.method)return fail(404,'identity_route_not_found');
    const origin=request.headers.get('origin') ?? (request.method==='GET' ? appOrigin : null);
    if(!origin||(!origins.has(origin)&&origin!==appOrigin&&!(localDevelopment&&isLocalOrigin(origin))))
      return fail(403,'identity_origin_denied');
    const target=new URL(provider.href.replace(/\/$/,'')+'/'+action);
    const canonical = productionOrigins.has(origin);
    const upstreamOrigin = canonical && productionOrigins.has(appOrigin) ? appOrigin : origin;
    const headers=new Headers({origin:upstreamOrigin,'x-neon-auth-middleware':'true'});
    for(const name of ['content-type','user-agent','x-neon-client-info']){
      const value=request.headers.get(name);
      if(value)headers.set(name,value);
    }
    const cookies=(request.headers.get('cookie')??'').split(';').map(cookie=>cookie.trim())
      .filter(cookie=>/^__Secure-neon-auth\.[^=;\s]+=/.test(cookie));
    if(cookies.length)headers.set('cookie',cookies.join('; '));
    try{
      const response=await requestUpstream(target,{
        method:request.method,headers,body:payload,redirect:'manual',signal:AbortSignal.timeout(10000),
      });
      const result=new Headers({'cache-control':noStore});
      for(const name of ['content-type','set-auth-jwt','set-auth-token']){
        const value=response.headers.get(name);
        if(value)result.set(name,value);
      }
      const setCookies = response.headers.getSetCookie();
      const hasNewSessionCookie = setCookies.some(cookie=>cookie.startsWith('__Secure-neon-auth.session_token='));
      for(const cookie of setCookies){
        if(!cookie.startsWith('__Secure-neon-auth.'))continue;
        const local=cookie.replace(/;\s*(?:domain=[^;]*|path=[^;]*|samesite=[^;]*|partitioned)(?=;|$)/gi,'');
        const domain=canonical?'; Domain=.nexodistrito.lat':'';
        result.append('set-cookie',local+'; Path=/identity; SameSite=Lax'+domain);
      }
      if(canonical && action==='get-session' && url.searchParams.get('shareSession')==='1' && response.ok && !hasNewSessionCookie){
        const tokens = new Set(cookies.filter(cookie=>/^__Secure-neon-auth\.session_token=[^;\s]+$/.test(cookie)));
        if(tokens.size===1){
          const body = await response.clone().json().catch(()=>null);
          const session = body?.data ?? body;
          if(session?.user?.id && session?.session?.id){
            result.append('set-cookie',[...tokens][0]+'; Secure; HttpOnly; Path=/identity; SameSite=Lax; Domain=.nexodistrito.lat');
          }
        }
      }
      return new Response(response.body,{status:response.status,headers:result});
    }catch(error){
      console.error('Neon Auth proxy upstream failure',{
        action,errorType:error instanceof Error?error.name:'unknown',
      });
      return fail(502,'identity_provider_unavailable');
    }
  };
}
