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
