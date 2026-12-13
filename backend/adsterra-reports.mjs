const endpoint = 'https://api3.adsterratools.com/publisher/stats.json';

export function installAdsterraReports({route, admin, token, fetcher = fetch}) {
  let cached;
  let pending;
  route('GET','/api/admin/adsterra-report',admin,null,null,async()=>{
    if (!token) return {configured:false};
    if (cached && cached.expiresAt > Date.now()) return cached.report;
    pending ??= (async()=>{
      const end = new Date();
      const start = new Date(end.getTime() - 29 * 86_400_000);
      const from = start.toISOString().slice(0,10);
      const to = end.toISOString().slice(0,10);
      const url = new URL(endpoint);
      url.search = new URLSearchParams({start_date:from,finish_date:to,group_by:'date'});
      let payload;
      try {
        const response = await fetcher(url,{headers:{'X-API-Key':token,Accept:'application/json'},
          signal:AbortSignal.timeout(8000),redirect:'error'});
        if (response.status === 401 || response.status === 403) return {configured:true,error:'credentials'};
        if (!response.ok) return {configured:true,error:'provider'};
        payload = await response.json();
      } catch {
        return {configured:true,error:'provider'};
      }
      if (!Array.isArray(payload?.items)) return {configured:true,error:'provider'};
      const rows = payload.items.map(item=>({date:item.date,impressions:Number(item.impression),
        clicks:Number(item.clicks),revenue:Number(item.revenue)}));
      if (rows.some(row=>typeof row.date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
          ![row.impressions,row.clicks,row.revenue].every(Number.isFinite))) return {configured:true,error:'provider'};
      rows.sort((a,b)=>b.date.localeCompare(a.date));
      const report = {configured:true,from,to,rows};
      cached = {report,expiresAt:Date.now()+5*60_000};
      return report;
    })().finally(()=>{pending=undefined;});
    return pending;
  });
}
