'use strict';
// New storage/version interoperability and malformed nested Undo only.
// DOM helper reused without executing any inherited test or business transform.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const cp=require('node:child_process'),Module=require('node:module');
const {test}=require('node:test');
const root=path.resolve(__dirname,'..'),key='KTS_DAVONG_WORKING_ROWS_V1';
const current=fs.readFileSync(path.join(root,'app/unified-core.js'),'utf8');
const legacy=cp.execFileSync('git',['-C',root,'show','14a41425d49512cd3a7c2fb6466332ca05f16315:app/unified-core.js'],{encoding:'utf8'});
function fixture(source){
  let helper=fs.readFileSync(path.join(__dirname,'issue6-owned-ledger-restore.test.cjs'),'utf8').split('async function main(){')[0];
  const line='const src=fs.readFileSync(path.join(__dirname,"../app/unified-core.js"),"utf8");';
  assert.ok(helper.includes(line));
  helper=helper.replace(line,'const src='+JSON.stringify(source)+';');
  const file=path.join(__dirname,'active-ledger-inline-fixture.cjs');
  const mod=new Module(file,module);mod.filename=file;mod.paths=module.paths;
  mod._compile(helper+'\nmodule.exports=setup;',file);
  return mod.exports;
}
const modern=fixture(current),old=fixture(legacy);
function snapshot(){
  const origin='  SYNTHETIC_SOURCE_A\n\nSYNTHETIC_SOURCE_B\nSYNTHETIC_SOURCE_C  ';
  const rows=['A','B','C'].map((label,i)=>({id:'r'+i,groupId:'g'+i,text:'SYNTHETIC_SOURCE_'+label,alive:true,sourceLine:[1,3,4][i]}));
  const groups=rows.map((r,i)=>({id:'g'+i,type:'plain',key:'',rowIds:[r.id]}));
  return {scope:{schema:'KTS_UNDO_SCOPE_V1',region:'mn',date:'2026-10-15'},origin,input:origin,
    output:rows.map(r=>r.text).join('\n'),rows,groups,selected:['r0'],ledgerActive:true,
    sourceRegion:'mn',sourceDate:'2026-10-15',originalChatText:origin};
}
function ledger(){
  const before=snapshot(),rows=structuredClone(before.rows);rows[0].alive=false;
  return {schema:key,app:'tach-dai-davong',engine:'046935677f9d88468b71246410444c27435c72e1415aeb359c799452584c36eb',
    origin:before.origin,raw_original:before.origin,region:'mn',date:'2026-10-15',rows,groups:structuredClone(before.groups),undo:[before]};
}
function load(setup,data){return setup(new Map([[key,JSON.stringify(data)]]),false,'',data.origin);}
function checks(node){const found=[];if(node?.tag==='input'&&node.type==='checkbox')found.push(node);
  for(const child of node?.children||[])found.push(...checks(child));return found;}

test('malformed nested Undo never throws, consumes state or changes current active ledger',async()=>{
  const data=ledger();data.undo[0].groups[0].rowIds=null;
  const x=load(modern,data),before={raw:x.nodes.dvInput.value,output:x.nodes.dvOutput.value,bytes:x.store.getItem(key)};
  await assert.doesNotReject(()=>x.nodes.dvUndo.click());
  assert.equal(x.nodes.dvInput.value,before.raw);assert.equal(x.nodes.dvOutput.value,before.output);
  assert.equal(x.store.getItem(key),before.bytes);
});

test('valid scoped active Undo restores exact rows and raw without recomputing a wager',async()=>{
  const data=ledger(),x=load(modern,data);
  await x.nodes.dvUndo.click();
  assert.equal(x.nodes.dvInput.value,data.raw_original);
  assert.equal(x.nodes.dvOutput.value,snapshot().output);
});

test('active legacy cut round-trip retains raw and restores only source-bound Undo',async()=>{
  const data=ledger(),x=load(old,data);
  assert.equal(x.nodes.dvInput.value,data.raw_original);
  const boxes=checks(x.nodes.dvTapResultList);
  assert.ok(boxes.length>=2,'Expected active plain-row checkboxes from real renderer');
  boxes[0].checked=true;boxes[0].emit('change');await x.nodes.dvCutSelection.click();
  const saved=JSON.parse(x.store.getItem(key));
  assert.equal(saved.undo.at(-1).scope,undefined,'Released baseline writes legacy unscoped snapshot');
  const y=load(modern,saved),outputBefore=y.nodes.dvOutput.value;
  await y.nodes.dvUndo.click();
  assert.notEqual(y.nodes.dvOutput.value,outputBefore,'Current source should recover qualified same-source legacy Undo');
  assert.equal(y.nodes.dvInput.value,data.raw_original);
  assert.equal(y.nodes.dvOutput.value,'SYNTHETIC_SOURCE_B\nSYNTHETIC_SOURCE_C');
});

test('legacy Undo with mismatched source, raw, scope or invalid rows stays held and byte-preserved',async()=>{
  const mutations=[s=>s.origin+='OTHER',s=>s.input+='OTHER',s=>s.originalChatText+='OTHER',
    s=>s.sourceRegion='mb',s=>s.sourceDate='2026-10-16',s=>s.ledgerActive=false,
    s=>s.groups[0].rowIds=null,s=>s.selected=['r404']];
  for(const change of mutations){
    const data=ledger();delete data.undo[0].scope;change(data.undo[0]);
    const x=load(modern,data),before={input:x.nodes.dvInput.value,output:x.nodes.dvOutput.value,bytes:x.store.getItem(key)};
    await assert.doesNotReject(()=>x.nodes.dvUndo.click());
    assert.equal(x.nodes.dvInput.value,before.input);assert.equal(x.nodes.dvOutput.value,before.output);
    assert.equal(x.store.getItem(key),before.bytes);
  }
});

test('legacy immutable row provenance must match parent while the valid lookalike restores',async()=>{
  for(const change of [s=>s.rows[1].text='DIFFERENT_SOURCE_ROW',s=>s.rows[1].sourceLine=99,
    s=>s.rows.reverse(),s=>s.groups[0].key='DIFFERENT_GROUP']){
    const data=ledger();delete data.undo[0].scope;change(data.undo[0]);
    const x=load(modern,data),before={output:x.nodes.dvOutput.value,bytes:x.store.getItem(key)};
    await x.nodes.dvUndo.click();
    assert.equal(x.nodes.dvOutput.value,before.output);assert.equal(x.store.getItem(key),before.bytes);
  }
  const data=ledger();delete data.undo[0].scope;const x=load(modern,data);
  await x.nodes.dvUndo.click();assert.equal(x.nodes.dvOutput.value,snapshot().output);
});
