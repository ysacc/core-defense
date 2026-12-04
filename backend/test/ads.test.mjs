import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdManager } from '../../ad-manager.mjs';

test('commercial adapters remain inactive without both consent and placement',async()=>{
  const provider={available:()=>true,showRewarded:()=>({viewed:true})};
  assert.deepEqual(await createAdManager({provider}).rewarded(),{status:'unavailable'});
  assert.deepEqual(await createAdManager({provider,enabled:true,consent:()=>true}).rewarded(),{status:'unavailable'});
});

test('a provider browser callback can never mint Nexus Credits',async()=>{
  const manager=createAdManager({enabled:true,consent:()=>true,configured:['rewarded-game'],
    provider:{available:()=>true,showRewarded:()=>({viewed:true,credits:1000})}});
  assert.deepEqual(await manager.rewarded(),{status:'awaiting-verification'});
});
