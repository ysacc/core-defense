const applications = [
  ['PUBLIC_ECOSYSTEM_HOME_URL', 'Portal principal', '⌂'],
  ['PUBLIC_ANIME_WIKI_URL', 'Anime Wiki', '◇'],
  ['PUBLIC_NEWS_URL', 'Noticias', '▤'],
];

export function ecosystemNavigation(env, currentOrigin) {
  const rendered = [];
  const seen = new Set();
  for (const [variable, label, icon] of applications) {
    const configured = env[variable]?.trim();
    if (!configured) continue;
    let url;
    try { url = new URL(configured); } catch {}
    if (url?.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new Error(variable + ' debe contener una URL HTTPS pública, sin credenciales, parámetros ni fragmento.');
    }
    if (url.origin === currentOrigin || seen.has(url.href)) {
      throw new Error(variable + ' debe apuntar a una aplicación distinta.');
    }
    seen.add(url.href);
    const href = url.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
    rendered.push(`<a href="${href}"><span aria-hidden="true">${icon}</span> ${label}</a>`);
  }
  if (!rendered.length) return '';
  return ['<span class="rail-label">ECOSISTEMA</span>', ...rendered].join('\n        ');
}
