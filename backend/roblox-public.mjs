import { creatorId, robloxGames } from '../roblox/catalog.mjs';

let cached, expires = 0, pending;
// Fixed upstreams only. Never accept a URL or arbitrary universe from a browser.
export async function publicRoblox(fetcher = fetch) {
  if (cached && Date.now() < expires) return cached;
  if (pending) return pending;
  pending = (async()=>{
    const ids = robloxGames.map(game=>game.universeId).join(',');
    const read = async url=>{
      const response = await fetcher(url,{signal:AbortSignal.timeout(5000)});
      if (!response.ok) throw new Error('roblox_unavailable');
      return response.json();
    };
    const [details,images] = await Promise.all([
      read('https://games.roblox.com/v1/games?universeIds='+ids),
      read('https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds='+ids+'&countPerUniverse=1&defaults=true&size=768x432&format=Png&isCircular=false').catch(()=>({data:[]})),
    ]);
    const games = robloxGames.map(game=>{
      const detail = details.data?.find(row=>String(row.id)===game.universeId && String(row.rootPlaceId)===game.placeId && row.creator?.id===creatorId && row.creator.type==='User');
      const image = images.data?.find(row=>String(row.universeId)===game.universeId)?.thumbnails?.find(row=>row.state==='Completed')?.imageUrl;
      const cover = typeof image==='string' && /^https:\/\/tr\.rbxcdn\.com\//.test(image) ? image : game.cover;
      const number = value=>Number.isSafeInteger(value) && value>=0 ? value : null;
      return {...game,cover,stats:detail ? {playing:number(detail.playing),visits:number(detail.visits),favorites:number(detail.favoritedCount),maxPlayers:number(detail.maxPlayers)} : null,verified:Boolean(detail)};
    });
    cached = {games,updatedAt:new Date().toISOString()}; expires=Date.now()+300000;
    return cached;
  })().finally(()=>{pending=null;});
  return pending;
}

