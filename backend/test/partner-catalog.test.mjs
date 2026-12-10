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

test('only Snake 2048 may use the exact external Playgama export path',()=>{
  const snake={...item,slug:'snake-2048-64be-1',url:'https://snake-2048.com/export?clid=fixture'};
  assert.equal(partnerCatalog(config('',[snake]))[0].url,snake.url);
  assert.throws(()=>partnerCatalog(config('',[{...snake,slug:'other-game'}])),/oficial/);
  assert.throws(()=>partnerCatalog(config('',[{...snake,url:'https://snake-2048.com/elsewhere?clid=fixture'}])),/oficial/);
});

test('an imported catalog can exceed the manual limit and preserves configured entries', () => {
  const imports = Array.from({length: 76}, (_, index) => ({
    ...item,
    slug: `imported-${index}`,
    url: `https://playgama.com/export/game/imported-${index}?clid=fixture`,
  }));
  const configured = {...imports[0], title: 'Título editorial'};
  assert.deepEqual(partnerCatalog({}, imports), []);
  const result = partnerCatalog(config('', [configured]), imports);
  assert.equal(result.length, 76);
  assert.equal(result[0].title, configured.title);
  assert.equal(result[75].url, imports[75].url);
});
