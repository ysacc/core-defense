import test from 'node:test';
import assert from 'node:assert/strict';
import { partnerCatalog } from '../partner-catalog.mjs';

const item={provider:'playgama',slug:'popping-candies',title:'Popping Candies',description:'Juego de lógica.',mode:'embed'};
const base='https://playgama.com/export/game/popping-candies';
const config=(url,records=[{...item,url}])=>({PUBLIC_PARTNER_PILOT:'1',PUBLIC_PARTNER_GAMES:JSON.stringify(records)});
test('partner pilot is opt-in and preserves the provider-issued attribution',()=>{
  assert.deepEqual(partnerCatalog({PUBLIC_PARTNER_GAMES:'bad JSON'}),[]);
  assert.equal(partnerCatalog(config(base+'?clid=fixture'))[0].url,base+'?clid=fixture');
  assert.throws(()=>partnerCatalog(config(base)),/clid/);
});
test('partner pilot refuses unapproved hosts, unsafe origins and duplicate slugs',()=>{
  assert.throws(()=>partnerCatalog(config('https://playgama.com.attacker.invalid/export/game/a?clid=1')),/oficial/);
  assert.throws(()=>partnerCatalog(config('https://someone@playgama.com/export/game/a?clid=1')),/oficial/);
  assert.throws(()=>partnerCatalog(config('',[{...item,url:base+'?clid=1'},{...item,url:base+'?clid=1'}])),/inválida/);
});
