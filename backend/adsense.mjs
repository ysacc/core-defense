export function adsenseVerification(env, siteOrigin) {
  const publisher = env.PUBLIC_ADSENSE_PUBLISHER_ID?.trim();
  const approvedHost = env.PUBLIC_ADSENSE_SITE_HOST?.trim().toLowerCase();
  if (!publisher && !approvedHost) return null;
  if (!/^pub-[0-9]{16}$/.test(publisher ?? '')) {
    throw new Error('PUBLIC_ADSENSE_PUBLISHER_ID must be an AdSense publisher ID');
  }
  const url = new URL(siteOrigin);
  const label = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
  const domain = new RegExp('^(?:' + label + '\\.)+[a-z]{2,63}$');
  if (!approvedHost || !domain.test(approvedHost) || url.protocol !== 'https:' ||
      url.port || url.hostname !== approvedHost || /(^|\.)vercel\.app$/.test(approvedHost)) {
    throw new Error('PUBLIC_ADSENSE_SITE_HOST must match the registered custom HTTPS publishing domain');
  }
  return {
    adsTxt: 'google.com, ' + publisher + ', DIRECT, f08c47fec0942fa0\n',
    meta: '<meta name="google-adsense-account" content="ca-' + publisher + '">',
  };
}

// Official active seller lines recommended by GameMonetize for the owner's approved site.
const gamemonetizeSellers=[
  'google.com, pub-5519830896693885, DIRECT, f08c47fec0942fa0',
  'google.com, pub-4764333688337558, DIRECT, f08c47fec0942fa0',
];
export function publisherAdsTxt(verification,origin){
  const existing=(verification?.adsTxt??'').split('\n').filter(Boolean);
  if(origin==='https://games.nexodistrito.lat' || origin==='https://nexodistrito.lat'){
    const fresh=gamemonetizeSellers.filter(line=>!existing.includes(line));
    if(fresh.length)existing.push('#GameMonetize.com',...fresh);
  }
  return existing.length?existing.join('\n')+'\n':'';
}
