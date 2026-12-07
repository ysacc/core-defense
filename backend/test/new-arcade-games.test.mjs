import test from 'node:test';
import assert from 'node:assert/strict';
import {maps,move} from '../../juegos/ruta-de-carga/maps.mjs';

test('each charge map has a valid solution within its battery budget',()=>{
  for(const map of maps){
    const queue=[{cell:0,energy:map.energy,steps:0,result:null}];
    const seen=new Set();
    let solved=false;
    for(const state of queue){
      if(state.result==='win'){solved=true;break;}
      const key=state.cell+':'+state.energy;
      if(state.result||seen.has(key))continue;
      seen.add(key);
      for(const offset of [-7,-1,1,7]){
        const next=move(map,state,state.cell+offset);
        if(next!==state)queue.push(next);
      }
    }
    assert.ok(solved);
  }
});

test('the drone stops at walls, consumes power and recharges on stations',()=>{
  const map=maps[0],start={cell:0,energy:map.energy,steps:0,result:null};
  assert.equal(move(map,start,7),start);
  assert.deepEqual(move(map,start,1),{cell:1,energy:8,steps:1,result:null});
  assert.equal(move(map,{cell:16,energy:1,steps:4,result:null},17).energy,9);
  assert.equal(move(map,{cell:1,energy:1,steps:4,result:null},2).result,'empty');
});
