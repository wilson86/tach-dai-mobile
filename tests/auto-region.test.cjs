'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../app/auto-region.js');
const config={enabled:true,today:true,times:{mn:'08:00',mt:'16:15',mb:'18:30'}};
const at=s=>Date.parse(s+'+07:00');
test('opt-in, historical dates and invalid configurations never select a region',()=>{
  for(const patch of [{enabled:false},{today:false},{times:{}},{times:{mn:'12:00',mt:'12:00',mb:'19:00'}},{times:{mn:'24:00',mt:'16:00',mb:'18:00'}}])
    assert.equal(A.target({...config,...patch},at('2026-12-02T16:00:00')),null);
});
test('exact daily cutovers and both nearest neighbors; fixture hours are not defaults',()=>{
 for(const [time,region] of [['07:59:59','mb'],['08:00:00','mn'],['08:00:01','mn'],['16:14:59','mn'],['16:15:00','mt'],['16:15:01','mt'],['18:29:59','mt'],['18:30:00','mb'],['18:30:01','mb']])
   assert.deepEqual(A.target(config,at('2026-12-02T'+time)),{region,date:'2026-12-02',today:true});
});
test('offline GMT+7 midnight independent of host timezone and Intl',()=>{
 assert.deepEqual(A.clock(Date.parse('2026-12-02T16:59:59Z')),{date:'2026-12-02',minute:1439});
 assert.deepEqual(A.clock(Date.parse('2026-12-02T17:00:00Z')),{date:'2026-12-03',minute:0});
 assert.deepEqual(A.target(config,at('2026-12-03T00:00:00')),{region:'mb',date:'2026-12-03',today:true});
 assert.throws(()=>A.clock(NaN));
});
test('all three explicit idle capabilities required, every unknown or busy state holds',()=>{
 const idle={schema:A.SCHEMA,idle:true};
 assert.equal(A.allIdle([idle,idle,idle]),true);
 for(const bad of [null,undefined,{}, {...idle,idle:false},{...idle,schema:'unknown'}])
   for(let i=0;i<3;i++){const states=[idle,idle,idle];states[i]=bad;assert.equal(A.allIdle(states),false)}
 assert.equal(A.allIdle([idle,idle]),false);
});
