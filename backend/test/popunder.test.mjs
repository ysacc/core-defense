import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPopunderController,GAMES_POPUNDER_SRC,MONETAG_ONCLICK_SRC,MONETAG_ONCLICK_ZONE} from '../../popunder.mjs';
function fixture(overrides={}){
  const scripts=[];let reloads=0;
  const controller=createPopunderController({
    origin:'https://games.nexodistrito.lat', pathname:'/', topLevel:true,
    document:{
      head:{appendChild:s=>scripts.push(s)},
      createElement:()=>({attrs:{},dataset:{},setAttribute(k,v){this.attrs[k]=v;},remove(){this.removed=true;}})
    },reload:()=>reloads++,random:()=>0.25,...overrides
  });
  return {controller,scripts,reloads:()=>reloads};
}
const settings={enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:15};
const eligible={permitted:true,guest:true,settings};
test('only approved catalog and top-level visitor, explicit consent, verified guest, valid enabled configuration',()=>{
  for(const override of [{origin:'https://nexodistrito.lat'},{pathname:'/juegos/overdrive/'},{topLevel:false}]){
    const f=fixture(override);assert.equal(f.controller.sync(eligible),false);assert.equal(f.scripts.length,0);
  }
  for(const option of [{permitted:false},{permitted:null},{guest:false},{guest:null},{settings:null},{settings:{...settings,enabled:false}},{settings:{...settings,adsterraWeight:101}},{settings:{...settings,monetagWeight:0}},{settings:{...settings,cooldownMinutes:-1}}]){
    const f=fixture();assert.equal(f.controller.sync({...eligible,...option}),false);assert.equal(f.scripts.length,0);
  }
});
test('Monetag OnClick uses exact supplied tag once, provider consent revoked by reload',()=>{
  const f=fixture();assert.equal(f.controller.sync(eligible),true);assert.equal(f.controller.sync(eligible),true);
  assert.equal(f.scripts.length,1);assert.equal(f.scripts[0].src,MONETAG_ONCLICK_SRC);assert.equal(f.scripts[0].dataset.zone,MONETAG_ONCLICK_ZONE);
  f.controller.sync({...eligible,permitted:false});f.controller.revoke();
  assert.equal(f.scripts[0].removed,true);assert.equal(f.reloads(),1);assert.equal(f.controller.active(),false);
});
test('Adsterra weighting stable per page, exact official script; provider switch reloads before new script',()=>{
  const f=fixture({random:()=>0.75});assert.equal(f.controller.sync(eligible),true);assert.equal(f.controller.sync(eligible),true);
  assert.equal(f.scripts.length,1);assert.equal(f.scripts[0].src,GAMES_POPUNDER_SRC);assert.equal(f.scripts[0].attrs['data-cfasync'],'false');
  assert.equal(f.controller.sync({...eligible,settings:{...settings,monetagWeight:100,adsterraWeight:0}}),false);
  assert.equal(f.scripts.length,1);assert.equal(f.reloads(),1);
});
test('100% of eligible visitor samples can go to either official provider',()=>{
 for(const [monetagWeight,src] of [[0,GAMES_POPUNDER_SRC],[100,MONETAG_ONCLICK_SRC]]){
   for(const sample of [0,0.49,0.99]){
     const f=fixture({random:()=>sample});
     assert.equal(f.controller.sync({...eligible,settings:{...settings,monetagWeight,adsterraWeight:100-monetagWeight}}),true);
     assert.equal(f.scripts[0].src,src);assert.equal(f.scripts.length,1);
   }
 }
});
