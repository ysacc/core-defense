import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../../inicio/index.html', import.meta.url), 'utf8');
const code = html.match(/<script data-nexo-monetag-gate>([\s\S]*?)<\/script>/)?.[1];
assert.ok(code);

function mock({origin='https://nexodistrito.lat',pathname='/',consent=null}={}) {
  const listeners = new Map();
  const scriptNodes = [];
  let reloads = 0;
  const directLink = {
    dataset:{sponsoredHref:'https://uplcm.com/4/12544402'},
    href:null, removeAttribute(name){if(name==='href')this.href=null;},
  };
  const section = {hidden:true,querySelector(){return directLink;}};
  const location = {origin,pathname,reload(){reloads++;}};
  const listen = (name, callback)=>listeners.set(name,callback);
  const document = {
    getElementById(id){assert.equal(id,'district-sponsored');return section;},
    createElement(name){assert.equal(name,'script');return {dataset:{},remove(){this.removed=true;}};},
    body:{appendChild(script){scriptNodes.push(script);}},
    addEventListener:listen,
  };
  const window = {
    nexoConsent: {current:()=>consent},
    addEventListener:listen,
  };
  // Only a fake DOM; no script requests, no ad clicks.
  vm.runInNewContext(code,{document,window,location});
  return {
    section,directLink,scriptNodes,location,
    fire(name){listeners.get(name)?.();},
    change(value){consent=value;listeners.get('nexo:consent-change')?.();},
    reloads:()=>reloads,
  };
}

test('Monetag loads neither format absent consent or after explicit denial',()=>{
  for(const consent of [null,{advertising:false},{analytics:true,advertising:false}]) {
    const env=mock({consent});
    env.fire('DOMContentLoaded');
    assert.equal(env.scriptNodes.length,0);
    assert.equal(env.section.hidden,true);
    assert.equal(env.directLink.href,null);
    assert.equal(env.reloads(),0);
  }
});

test('Monetag loads exact IPP zone once and reveals voluntary sponsored link on acceptance',()=>{
  const env=mock();
  env.fire('DOMContentLoaded');
  env.change({advertising:true});
  env.fire('pageshow');
  env.change({advertising:true,analytics:true});
  assert.equal(env.scriptNodes.length,1);
  assert.equal(env.scriptNodes[0].src,'https://nap5k.com/tag.min.js');
  assert.equal(env.scriptNodes[0].dataset.zone,'12544401');
  assert.equal(env.directLink.href,'https://uplcm.com/4/12544402');
  assert.equal(env.section.hidden,false);
});

test('Monetag reads saved advertising consent and reloads after withdrawal',()=>{
  const env=mock({consent:{advertising:true}});
  env.fire('DOMContentLoaded');
  assert.equal(env.scriptNodes.length,1);
  env.change({advertising:false});
  env.change({advertising:false});
  assert.equal(env.reloads(),1);
  assert.equal(env.scriptNodes[0].removed,true);
  assert.equal(env.directLink.href,null);
  assert.equal(env.section.hidden,true);
});

test('Monetag never loads on games, other origins or private routes',()=>{
  for(const [origin,pathname] of [
    ['https://games.nexodistrito.lat','/'],
    ['https://nexodistrito.lat','/cuenta/'],
    ['https://nexodistrito.lat','/inicio/index.html'],
    ['https://nexodistrito.lat.example.net','/'],
    ['http://nexodistrito.lat','/'],
  ]) {
    const env=mock({origin,pathname,consent:{advertising:true}});
    env.fire('DOMContentLoaded');
    env.change({advertising:true});
    assert.equal(env.scriptNodes.length,0);
    assert.equal(env.section.hidden,true);
    assert.equal(env.directLink.href,null);
  }
});

test('sponsored link is explicit and inert by default, with no click handler',()=>{
  const section=html.match(/<aside id="district-sponsored"[\s\S]*?<\/aside>/)?.[0];
  assert.ok(section);
  assert.match(section,/<aside[^>]+hidden>/);
  assert.match(section,/Publicidad · Monetag/);
  assert.match(section,/Enlace patrocinado externo/);
  assert.match(section,/data-sponsored-href="https:\/\/uplcm\.com\/4\/12544402"/);
  assert.match(section,/target="_blank" rel="sponsored noopener noreferrer"/);
  assert.doesNotMatch(section,/\shref=|onclick=/);
  assert.doesNotMatch(code,/window\.open|Notification|serviceWorker|importScripts/);
  assert.match(html,/<meta name="monetag" content="fa9a41a80d68dbbcd13165495da6daba">/);
});
