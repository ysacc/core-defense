import test from 'node:test';
import assert from 'node:assert/strict';
import {act,maxFloor,neighbors,newRun,nextFloor} from '../../juegos/umbral-de-sal/engine.mjs';

test('generated sectors keep objectives reachable and enemies off walls',()=>{
  for(let seed=1;seed<=20;seed++){
    let run=newRun('normal',seed);
    for(let floor=1;floor<=maxFloor;floor++){
      const reachable=new Set([run.cell]);
      const queue=[run.cell];
      for(const cell of queue){
        for(const next of neighbors(cell)){
          if(reachable.has(next)||run.walls.includes(next))continue;
          reachable.add(next);queue.push(next);
        }
      }
      assert.ok([run.exit,...run.shards,...run.swarm.map(enemy=>enemy.cell)].every(cell=>reachable.has(cell)));
      assert.ok(run.shards.every(shard=>!run.swarm.some(enemy=>enemy.cell===shard)));
      if(floor<maxFloor)run=nextFloor({...run,phase:'upgrade'},'plating');
      else assert.equal(run.swarm.filter(enemy=>enemy.kind==='core').length,1);
    }
  }
});
test('guard mitigates damage, pulse consumes charge, and the exit requires its objectives',()=>{
  let run={...newRun('normal',1),swarm:[{kind:'stalker',cell:39,hp:2}],charge:2};
  const guarded=act(run,{type:'guard'});
  assert.equal(guarded.hp,run.hp);
  assert.equal(guarded.charge,3);
  const pulsed=act(guarded,{type:'pulse'});
  assert.equal(pulsed.charge,1);
  assert.equal(pulsed.kills,1);
  assert.equal(act(pulsed,{type:'pulse'}),pulsed);
  run={...run,cell:7,swarm:[],collected:2};
  assert.equal(act(run,{type:'move',cell:8}).phase,'play');
  const cleared=act({...run,collected:3},{type:'move',cell:8});
  assert.equal(cleared.phase,'upgrade');
  const next=nextFloor(cleared,'blade');
  assert.equal(next.floor,2);
  assert.equal(next.damage,2);
  assert.equal(act({...run,floor:maxFloor,collected:3},{type:'move',cell:8}).phase,'won');
});
test('Mandíbula telegraphs its pressure wave and covering reduces the hit',()=>{
  const run={...newRun('normal',1),turn:2,swarm:[{kind:'core',cell:38,hp:8}]};
  const charged=act(run,{type:'guard'});
  assert.ok(charged.swarm[0].charging);
  assert.equal(act(charged,{type:'guard'}).hp,run.hp-1);
  assert.equal(act(charged,{type:'move',cell:41}).hp,run.hp);
});
