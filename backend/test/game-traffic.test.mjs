import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const common=readFileSync(new URL('../portal/nexo-common.js',import.meta.url),'utf8');
const tracker=common.slice(common.indexOf('  // Anonymous first-party game page'),common.indexOf('  function updateConsentState(value)'));
assert.ok(tracker.includes('window.nexoGameAnalytics'));
function fixture({consent=true,gpc=false,path='/colaboradores/example/',visible=true,partner=true}={}){
 const events=[],requests=[];
 const window={nexoConsent:{current:()=>({analytics:consent})},dataLayer:events,addEventListener(){}};
 const document={visibilityState:visible?'visible':'hidden',prerendering:false,addEventListener(){},querySelector(){return partner?{dataset:{provider:'playgama',game:'example'}}:null;}};
 const ctx={window,document,navigator:{globalPrivacyControl:gpc},location:{origin:'https://games.nexodistrito.lat',pathname:path},gamesOrigin:'https://games.nexodistrito.lat',crypto:{randomUUID:()=> 'aaabbbcc-0000-0000-0000-000000000000'},fetch:async(url,options)=>{requests.push({url,...options,body:JSON.parse(options.body)});return {ok:true};}};
 vm.runInNewContext(tracker,ctx);
 return {events,requests,record:window.nexoGameAnalytics.record,flush:()=>new Promise(r=>setImmediate(r)),consent(value){consent=value;}};
}
test('new game telemetry requires analytics consent, visible page and no GPC',async()=>{
 for(const opts of [{consent:false},{gpc:true},{visible:false}]){
  const f=fixture(opts);f.record('view');f.record('frame-request');await f.flush();
  assert.equal(f.events.length,0);assert.equal(f.requests.length,0);
 }
});
test('page views and iframe stages dedupe within page; anonymous ID stays out of GTM',async()=>{
 const f=fixture();f.record('frame-load');f.record('view');f.record('view');f.record('frame-request');f.record('frame-request');f.record('frame-load');f.record('load-click');f.record('load-click');await f.flush();
 assert.deepEqual(f.requests.map(r=>r.body.stage),['view','frame-request','frame-load','load-click']);
 assert.deepEqual(f.events.map(r=>r.event),['nexo_game_view','nexo_game_frame_request','nexo_game_frame_load','nexo_game_load_click']);
 assert.ok(f.requests.every(r=>r.credentials==='omit'&&r.referrerPolicy==='no-referrer'&&r.url==='/api/activity/game-traffic'));
 assert.ok(f.events.every(r=>!('id' in r) && r.game_provider==='playgama' && r.game_slug==='example'));
 f.consent(false);f.record('view');await f.flush();assert.equal(f.requests.length,4);
});
test('own game view is distinct; never records external frame stages for native games',async()=>{
 const f=fixture({path:'/juegos/overdrive/',partner:false});f.record('view');f.record('frame-request');await f.flush();
 assert.equal(f.requests.length,1);assert.equal(f.requests[0].body.provider,'nexo');
});
