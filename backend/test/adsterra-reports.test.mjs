import test from 'node:test';
import assert from 'node:assert/strict';
import { installAdsterraReports } from '../adsterra-reports.mjs';

test('registered report handler normalizes provider data and shares a short cache',async()=>{
  let calls=0, handler;
  const admin=()=>{};
  installAdsterraReports({admin,token:'fixture',route(method,path,access,params,body,registered){
    assert.equal(method,'GET');
    assert.equal(path,'/api/admin/adsterra-report');
    assert.equal(access,admin);
    handler=registered;
  },fetcher:async(url,options)=>{
    calls++;
    assert.equal(url.host,'api3.adsterratools.com');
    const group=url.searchParams.get('group_by');
    if (url.pathname.endsWith('/placements.json')) {
      return Response.json({items:[{id:32830396,title:'Smartlink_1'}].filter(()=>url.pathname.includes('6275787'))});
    }
    if (group === 'domain') return Response.json({items:[{domain:6275787,impression:3,clicks:0,revenue:.001}]});
    if (group === 'placement') return Response.json({items:[{placement:32830396,impression:3,clicks:0,revenue:.001}]});
    assert.equal(group,'date');
    assert.equal(options.headers['X-API-Key'],'fixture');
    return Response.json({items:[{date:'2026-12-12',impression:'100',clicks:'4',revenue:'1.23'}]});
  }});
  const reports=await Promise.all([handler(),handler()]);
  assert.deepEqual(reports[0].rows,[{date:'2026-12-12',impressions:100,clicks:4,revenue:1.23}]);
  assert.equal(await handler(),reports[0]);
  assert.equal(reports[0].domains[0].site,'Anime');
  assert.equal(reports[0].placements[0].name,'Smartlink_1');
  assert.equal(reports[0].placements[0].revenue,.001);
  assert.equal(calls,6);
});
