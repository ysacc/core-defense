import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPopunderController,GAMES_POPUNDER_SRC} from '../../popunder.mjs';
function fixture(overrides={}){
  const scripts=[];let reloads=0;
  const controller=createPopunderController({
    origin:'https://games.nexodistrito.lat', pathname:'/', topLevel:true,
    document:{
      head:{appendChild:s=>scripts.push(s)},
      createElement:()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v;},remove(){this.removed=true;}})
    },reload:()=>reloads++,random:()=>0.25,...overrides
  });
  return {controller,scripts,reloads:()=>reloads};
}
const eligible={permitted:true,guest:true,settings:{enabled:true,adsterraWeight:50}};
test('only approved catalog and top-level visitor, explicit consent, verified guest, valid enabled configuration',()=>{
  for(const override of [{origin:'https://nexodistrito.lat'},{pathname:'/juegos/overdrive/'},{topLevel:false}]){
    const f=fixture(override);assert.equal(f.controller.sync(eligible),false);assert.equal(f.scripts.length,0);
  }
  for(const option of [{permitted:false},{guest:false},{guest:null},{settings:null},{settings:{enabled:false,adsterraWeight:100}},{settings:{enabled:true,adsterraWeight:0}},{settings:{enabled:true,adsterraWeight:101}}]){
    const f=fixture();assert.equal(f.controller.sync({...eligible,...option}),false);assert.equal(f.scripts.length,0);
  }
});
test('provider code inserted in head exactly once, no synthetic interactions, revoke requires reload',()=>{
  const f=fixture();assert.equal(f.controller.sync(eligible),true);assert.equal(f.controller.sync(eligible),true);
  assert.equal(f.scripts.length,1);assert.equal(f.scripts[0].src,GAMES_POPUNDER_SRC);assert.equal(f.scripts[0].attrs['data-cfasync'],'false');
  f.controller.sync({...eligible,permitted:false});f.controller.revoke();
  assert.equal(f.scripts[0].removed,true);assert.equal(f.reloads(),1);assert.equal(f.controller.active(),false);
});
test('Adsterra administrative weighting remains stable per page',()=>{
  const f=fixture({random:()=>0.75});assert.equal(f.controller.sync(eligible),false);assert.equal(f.controller.sync(eligible),false);
  assert.equal(f.controller.sync({...eligible,settings:{enabled:true,adsterraWeight:100}}),true);
  assert.equal(f.scripts.length,1);f.controller.sync({...eligible,settings:{enabled:true,adsterraWeight:0}});assert.equal(f.reloads(),1);
});
