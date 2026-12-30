import test from 'node:test';
import assert from 'node:assert/strict';
import {robloxGames,creatorId,catalogTiles} from '../../roblox/catalog.mjs';
import {publicRoblox} from '../roblox-public.mjs';

test('official catalog preserves IDs, local routes and minimum age',()=>{
  assert.equal(robloxGames.length,5);
  assert.equal(new Set(robloxGames.map(game=>game.universeId)).size,5);
  for(const game of robloxGames){
    assert.equal(game.creatorId,creatorId);assert.equal(game.minimumAge,16);
    assert.equal(game.playUrl,'https://www.roblox.com/games/'+game.placeId+'/');
    assert.match(game.cover,/^https:\/\/tr\.rbxcdn\.com\//);
    assert.equal(catalogTiles([game])[0].platform,'roblox');
  }
});
test('public statistics require matching creator/place and completed official artwork',async()=>{
  const game=robloxGames[0];let calls=0;
  const result=await publicRoblox(async url=>{
    calls++;
    return Response.json(url.includes('thumbnails') ? {data:[{universeId:Number(game.universeId),thumbnails:[{state:'Completed',imageUrl:'https://evil.example/image.png'}]}]} : {data:[
      {id:Number(game.universeId),rootPlaceId:Number(game.placeId),creator:{id:creatorId,type:'User'},playing:0,visits:12,favoritedCount:0,maxPlayers:50},
      {id:Number(robloxGames[1].universeId),rootPlaceId:Number(robloxGames[1].placeId),creator:{id:1,type:'User'},playing:500},
    ]});
  });
  assert.equal(result.games[0].stats.playing,0);assert.equal(result.games[0].stats.visits,12);
  assert.equal(result.games[0].cover,game.cover);assert.equal(result.games[1].stats,null);
  await publicRoblox(()=>{throw Error('cache miss');});assert.equal(calls,2);
});

