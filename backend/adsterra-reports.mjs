const publisher = 'https://api3.adsterratools.com/publisher/';
const sites = {
  6261940: 'Juegos',
  6275787: 'Anime',
  6277067: 'Manga',
};

export function installAdsterraReports({route, admin, token, fetcher = fetch}) {
  let cached;
  let pending;
  async function request(path, params) {
    const url = new URL(path,publisher);
    if (params) url.search = new URLSearchParams(params);
    const response = await fetcher(url,{headers:{'X-API-Key':token,Accept:'application/json'},
      signal:AbortSignal.timeout(8000),redirect:'error'});
    if (!response.ok) throw new Error([401,403].includes(response.status) ? 'credentials' : 'provider');
    const {items} = await response.json();
    if (!Array.isArray(items)) throw new Error('provider');
    return items;
  }

  function stats(from,to,group) {
    return request('stats.json',{start_date:from,finish_date:to,group_by:group}).then(items=>items.map(item=>{
      const dimension = item[group];
      const row = {[group]:dimension, impressions:Number(item.impression), clicks:Number(item.clicks), revenue:Number(item.revenue)};
      if ((group === 'date' ? !/^\d{4}-\d{2}-\d{2}$/.test(dimension) : !/^\d+$/.test(dimension)) ||
          ![row.impressions,row.clicks,row.revenue].every(Number.isFinite)) throw new Error('provider');
      return row;
    }));
  }

  route('GET','/api/admin/adsterra-report',admin,null,null,async()=>{
    if (!token) return {configured:false};
    if (cached && cached.expiresAt > Date.now()) return cached.report;
    pending ??= (async()=>{
      const end = new Date();
      const from = new Date(end.getTime() - 29 * 86_400_000).toISOString().slice(0,10);
      const to = end.toISOString().slice(0,10);
      const [daily,domains,placements,...catalogs] = await Promise.allSettled([
        stats(from,to,'date'),stats(from,to,'domain'),stats(from,to,'placement'),
        ...Object.entries(sites).map(async ([id,site])=>
          (await request('domain/'+id+'/placements.json')).map(item=>[item.id,{site,name:item.title || item.alias}])),
      ]);
      if (daily.status === 'rejected') return {configured:true,error:daily.reason.message === 'credentials' ? 'credentials' : 'provider'};
      const lookup = new Map(catalogs.flatMap(result=>result.status === 'fulfilled' ? result.value : []));
      const report = {
        configured:true,from,to,
        rows:daily.value.sort((a,b)=>b.date.localeCompare(a.date)),
        domains:domains.value?.map(row=>({...row,site:sites[row.domain] ?? 'Dominio '+row.domain})),
        placements:placements.value?.map(row=>({...row,...lookup.get(Number(row.placement))})),
      };
      cached = {report,expiresAt:Date.now()+(domains.value && placements.value ? 5*60_000 : 30_000)};
      return report;
    })().finally(()=>{pending=undefined;});
    return pending;
  });
}
