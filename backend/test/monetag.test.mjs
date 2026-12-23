import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { chooseSponsor, launchContentSponsor, inSponsorCooldown, createSponsorController, isPortalSponsor, isGamesSponsor, MONETAG_DIRECT, ADSTERRA_DIRECT, SPONSOR_INTERVAL } from '../../sponsor-links.mjs';

const home=readFileSync(new URL('../../inicio/index.html',import.meta.url),'utf8');
const games=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const display=readFileSync(new URL('../../ad-display.mjs',import.meta.url),'utf8');
const code=home.match(/<script data-nexo-monetag-gate>([\s\S]*?)<\/script>/)?.[1];
assert.ok(code);

function ipp({origin='https://nexodistrito.lat',pathname='/',consent=null,gpc=false}={}) {
  const callbacks=new Map(), scripts=[];
  let reloads=0;
  const listen=(name,cb)=>callbacks.set(name,cb);
  const location={origin,pathname,reload(){reloads++;}};
  const navigator={globalPrivacyControl:gpc};
  const document={
    body:{appendChild(s){scripts.push(s);}},
    createElement(){return {dataset:{},remove(){this.removed=true;}};},
    addEventListener:listen,
  };
  const window={nexoConsent:{current:()=>consent},addEventListener:listen};
  vm.runInNewContext(code,{window,document,location,navigator});
  return {scripts,reloads:()=>reloads,fire(name){callbacks.get(name)?.();},change(v){consent=v;callbacks.get('nexo:consent-change')?.();}};
}

test('IPP honors consent and global privacy control, never loading at other origins or routes',()=>{
  for(const options of [{},{consent:{advertising:false}},{consent:{advertising:true},gpc:true},{origin:'https://games.nexodistrito.lat',consent:{advertising:true}},{pathname:'/cuenta/',consent:{advertising:true}}]){
    const env=ipp(options);env.fire('DOMContentLoaded');assert.equal(env.scripts.length,0);assert.equal(env.reloads(),0);
  }
});
test('IPP uses exact supplied zone once and reloads when revoked',()=>{
  const env=ipp();env.change({advertising:true});env.fire('DOMContentLoaded');
  assert.equal(env.scripts.length,1);assert.equal(env.scripts[0].dataset.zone,'12544401');assert.equal(env.scripts[0].src,'https://nap5k.com/tag.min.js');
  env.change({advertising:false});env.fire('pageshow');assert.equal(env.reloads(),1);assert.equal(env.scripts[0].removed,true);
});

function offerFixture(start=4*SPONSOR_INTERVAL) {
  const handlers=new Map(), writes=new Map(), network={textContent:''}, scheduled=[];
  let clock=start, reads=0;
  const link={href:null,removeAttribute(){this.href=null;},addEventListener(name,cb){handlers.set(name,cb);}};
  const section={hidden:true,querySelector(sel){return sel==='[data-sponsored-link]'?link:network;}};
  const sync=createSponsorController(section,{now:()=>clock,random:()=>0.1,storage:()=>({getItem(k){reads++;return writes.get(k);},setItem(k,v){writes.set(k,v);}}),schedule(cb){scheduled.push(cb);}});
  return {sync,section,link,network,reads:()=>reads,advance(ms){clock+=ms;},click(trusted=true){handlers.get('click')({type:'click',isTrusted:trusted});},flush(){scheduled.splice(0).forEach(cb=>cb());}};
}
test('both direct providers alternate in 15-minute buckets, and one offer stays stable per visit',()=>{
  assert.equal(chooseSponsor(undefined,2*SPONSOR_INTERVAL).href,MONETAG_DIRECT);
  assert.equal(chooseSponsor(undefined,3*SPONSOR_INTERVAL).href,ADSTERRA_DIRECT);
  const env=offerFixture();env.sync(true);assert.equal(env.link.href,MONETAG_DIRECT);env.advance(SPONSOR_INTERVAL);env.sync(true);assert.equal(env.link.href,MONETAG_DIRECT);
});
test('optional sponsor remains inert without consent; click cap does not intercept default anchor',()=>{
  const env=offerFixture();env.sync(false);assert.equal(env.reads(),0);assert.equal(env.section.hidden,true);assert.equal(env.link.href,null);
  env.sync(true);assert.equal(env.section.hidden,false);assert.equal(env.link.href,MONETAG_DIRECT);
  env.click(false);env.flush();assert.equal(env.section.hidden,false);
  env.click();assert.equal(env.link.href,MONETAG_DIRECT);env.flush();assert.equal(env.section.hidden,true);assert.equal(env.link.href,null);
  env.advance(SPONSOR_INTERVAL-1);env.sync(true);assert.equal(env.section.hidden,true);
  env.advance(1);env.sync(true);assert.equal(env.section.hidden,false);
  env.sync(false);assert.equal(env.link.href,null);
});
test('sponsor pages exactly restricted and navigation buttons retain content hrefs',()=>{
  assert.equal(isPortalSponsor('https://nexodistrito.lat','/'),true);assert.equal(isPortalSponsor('https://games.nexodistrito.lat','/'),false);
  assert.equal(isGamesSponsor('https://games.nexodistrito.lat','/'),true);assert.equal(isGamesSponsor('https://games.nexodistrito.lat','/juegos/a/'),false);
  assert.equal(isGamesSponsor('http://games.nexodistrito.lat','/'),false);
  for(const html of [home,games]){
    const aside=html.match(/<section[^>]*data-nexo-sponsored[\s\S]*?<\/section>/)?.[0];assert.ok(aside);
    assert.match(aside,/<section[^>]*hidden>/);assert.match(aside,/Publicidad/);assert.match(aside,/data-sponsored-link[^>]*target="_blank" rel="sponsored noopener noreferrer"/);
    assert.doesNotMatch(aside,/\shref=|onclick=/);
  }
  assert.match(games,/<a href="\/juegos\/overdrive\/" class="play-link">/);
  assert.match(display,/popunder\.sync/);assert.match(display,/window\.nexoConsent\?\.current\?\.\(\)\?\.advertising===true/);assert.match(display,/cleanupProvider=isAdsterra\?renderAdsterra\(placement.units\):render\(placement\)/);
  assert.match(home,/<meta name="monetag" content="fa9a41a80d68dbbcd13165495da6daba">/);
});

test('disclosed click sponsor launches exactly one approved provider, never cancels navigation',()=>{
 const event={isTrusted:true,button:0}, calls=[], reminders=[], now=10*SPONSOR_INTERVAL;
 const options={eligible:true,last:0,now,adsterra:ADSTERRA_DIRECT,random:()=>0.49,open:(...v)=>calls.push(v),remember:t=>reminders.push(t)};
 for(const e of [{isTrusted:false},{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{defaultPrevented:true},{button:1}]) assert.equal(launchContentSponsor({...event,...e},options),false);
 assert.equal(launchContentSponsor(event,{...options,eligible:false}),false);
 assert.equal(launchContentSponsor(event,{...options,last:now-1000}),false);
 assert.equal(calls.length,0);
 assert.equal(launchContentSponsor(event,options),true);
 assert.deepEqual(calls[0],[MONETAG_DIRECT,'_blank','noopener,noreferrer']);
 assert.equal(launchContentSponsor(event,{...options,random:()=>0.5}),true);
 assert.deepEqual(calls[1],[ADSTERRA_DIRECT,'_blank','noopener,noreferrer']);
 assert.deepEqual(reminders,[now,now]);
 assert.equal(launchContentSponsor(event,{...options,open(){throw Error('blocked');}}),true);
});
test('sponsor is bounded independently of generic sidebar sizing',()=>{
 const css=readFileSync(new URL('../../nexus.css',import.meta.url),'utf8');
 assert.match(css,/#games-sponsored \{[^}]*max-width:420px;[^}]*height:auto;min-height:74px/);
 assert.match(games,/<section id="games-sponsored"/);
 assert.doesNotMatch(games,/id="game-ad-notice"/);
 assert.doesNotMatch(css,/data-ad-supported/);
 assert.doesNotMatch(display,/launchContentSponsor|window\.open|data-ad-supported/);
});

test('admin weights and frequency govern attempts: zero allows each gesture, invalid settings fail closed',()=>{
 const e={button:0,isTrusted:true}, calls=[], now=10*SPONSOR_INTERVAL;
 const args={eligible:true,last:now,now,adsterra:ADSTERRA_DIRECT,random:()=>0.9,open:url=>calls.push(url),remember:()=>{}};
 assert.equal(launchContentSponsor(e,{...args,config:{enabled:true,monetagWeight:100,adsterraWeight:0,cooldownMinutes:0}}),true);
 assert.equal(calls[0],MONETAG_DIRECT);
 assert.equal(launchContentSponsor(e,{...args,config:{enabled:true,monetagWeight:0,adsterraWeight:100,cooldownMinutes:0}}),true);
 assert.equal(calls[1],ADSTERRA_DIRECT);
 for(const config of [null,{enabled:false,monetagWeight:50,adsterraWeight:50,cooldownMinutes:0},{enabled:true,monetagWeight:50,adsterraWeight:51,cooldownMinutes:0},{enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:10}])assert.equal(launchContentSponsor(e,{...args,config}),false);
});
