'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../app/auto-region.js');
const config={enabled:true,today:true};
const at=s=>Date.parse(s+'+07:00');
test('opt-in and historical dates retain manual scope',()=>{
  for(const patch of [{enabled:false},{today:false}])
    assert.equal(A.target({...config,...patch},at('2026-12-02T16:00:00')),null);
});
test('approved fixed GMT+7 boundaries and nearest neighbors',()=>{
 for(const [time,region] of [['00:00:00','mn'],['00:00:01','mn'],['16:29:59','mn'],['16:30:00','mt'],['16:30:01','mt'],['17:29:59','mt'],['17:30:00','mb'],['17:30:01','mb'],['23:59:59','mb']])
   assert.deepEqual(A.target(config,at('2026-12-02T'+time)),{region,date:'2026-12-02',today:true});
});
test('offline GMT+7 midnight independent of host timezone and Intl',()=>{
 assert.deepEqual(A.clock(Date.parse('2026-12-02T16:59:59Z')),{date:'2026-12-02',minute:1439});
 assert.deepEqual(A.clock(Date.parse('2026-12-02T17:00:00Z')),{date:'2026-12-03',minute:0});
 assert.deepEqual(A.target(config,at('2026-12-03T00:00:00')),{region:'mn',date:'2026-12-03',today:true});
 assert.throws(()=>A.clock(NaN));
});
test('legacy configured hours cannot alter fixed policy across the entire day',()=>{
 for(let minute=0;minute<1440;minute++){
  const now=at('2026-12-02T00:00:00')+minute*60000;
  assert.equal(A.target({...config,times:{mn:'08:00',mt:'09:00',mb:'10:00'}},now).region,
    minute<990?'mn':minute<1050?'mt':'mb');
 }
});
test('all three explicit idle capabilities required, every unknown or busy state holds',()=>{
 const idle={schema:A.SCHEMA,idle:true};
 assert.equal(A.allIdle([idle,idle,idle]),true);
 for(const bad of [null,undefined,{}, {...idle,idle:false},{...idle,schema:'unknown'}])
   for(let i=0;i<3;i++){const states=[idle,idle,idle];states[i]=bad;assert.equal(A.allIdle(states),false)}
 assert.equal(A.allIdle([idle,idle]),false);
});
