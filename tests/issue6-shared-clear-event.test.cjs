"use strict";
// Source-level integration: Unified may share NORMAL raw wager input between
// child frames, but never serialize one child's local-only exact-output ledger
// into sibling frames or overwrite a restored ledger at initial attach.
// Runs offline under Node, without browser, live customer data or network.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../app/unified-core.js"),"utf8");
const marker="// Unified source-input authority:";
const start=source.indexOf(marker);
assert.ok(start>0,"Shared-input section must exist");
const install=source.slice(start);
assert.ok(install.includes("installUnifiedSharedInput"));

const PREFIX="[[KTS_EXACT_OUTPUT_LEDGER_V1]]\n";
const raw="2d 89 98 b5n dx2,5n";
const newer="2d 219 b5n";
const tachLedger=PREFIX+JSON.stringify({schema:"KTS_EXACT_OUTPUT_LEDGER_V1",
  app:"tach-dai-mobile",engine:"TEST_ENGINE",region:"mn",date:"2026-10-15",
  origin:raw,rows:[{id:"1:1:row",sourceLine:1,text:"bt 89 98 b5n"}]});
const ngangLedger=PREFIX+JSON.stringify({schema:"KTS_EXACT_OUTPUT_LEDGER_V1",
  app:"tach-dai-ngang",engine:"TEST_ENGINE",region:"mn",date:"2026-10-15",
  origin:raw,rows:[{id:"1:1:row",sourceLine:1,text:"2d 89 98 b2n"}]});

function input(value){
  return{value,events:Object.create(null),addEventListener(name,fn){
    (this.events[name]||= []).push(fn);
  },trigger(name){
    for(const fn of this.events[name]||[]) fn({target:this});
  }};
}
function makeFrame(el){
  const win={events:Object.create(null),addEventListener(name,fn){
    (this.events[name]||=[]).push(fn);
  },emit(name,detail){for(const fn of this.events[name]||[])fn({detail});}};
  win.getUnifiedAutoRegionState=()=>({schema:'KTS_AUTO_REGION_IDLE_V2',engine:'TEST_ENGINE',sharedRawClearSafe:!win.forceHold});
  return {contentDocument:{getElementById(id){return id==="input"?el:null}},
    contentWindow:win,addEventListener(){}};
}
function build({tachValue=raw,ngangValue=raw,sessionValue=raw,davongValue=raw}={}){
  const tach=input(tachValue),ngang=input(ngangValue),davong=input(davongValue);
  const tachFrame=makeFrame(tach),ngangFrame=makeFrame(ngang);
  const clear=input(''),output=input('synthetic result'),label={textContent:''};davong.focus=()=>{};
  const store=new Map([["KTS_UNIFIED_SHARED_INPUT_V1",sessionValue]]);
  const sessionStorage={getItem(k){return store.get(k)||null},
    setItem(k,v){store.set(k,String(v))}};
  let mode="tach";
  const tabs={addEventListener(){}};
  const doc={readyState:"complete",
    getElementById(id){return {tachFrame,ngangFrame,dvInput:davong,dvClear:clear,dvOutput:output,dvResultLabel:label}[id]||null;},
    querySelector(selector){
      if(selector===".tab.active")return {dataset:{mode}};
      if(selector===".tabs")return tabs;
      return null;
    }};
  const context={document:doc,sessionStorage,console,EXPECTED_ENGINE:"TEST_ENGINE",
    setTimeout(fn){fn();},Date,Math};
  context.window={};context.$=id=>doc.getElementById(id);context.setDvStatus=()=>{};
  const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
  const clearLine=html.split(/\r?\n/).find(line=>line.startsWith("$('dvClear').addEventListener('click',"));
  assert.ok(clearLine,'Use actual shipping shell Clear handler');
  vm.runInNewContext(clearLine,context,{timeout:5000});
  vm.runInNewContext(install,context,{timeout:5000});
  return {tach,ngang,davong,tachFrame,ngangFrame,store,clear,output,
    setMode(next){mode=next;},shared(){return store.get("KTS_UNIFIED_SHARED_INPUT_V1")}};
}
{
 const t=build();t.setMode('davong');t.clear.trigger('click');
 assert.equal(t.davong.value,'');assert.equal(t.output.value,'');assert.equal(t.shared(),'');
 assert.equal(t.tach.value,'');assert.equal(t.ngang.value,'');
}
{
 const t=build({ngangValue:ngangLedger});t.clear.trigger('click');
 assert.equal(t.ngang.value,ngangLedger,'Never overwrite mode-local exact ledger');assert.equal(t.shared(),'');
}
{
 const t=build();t.tachFrame.contentWindow.getUnifiedAutoRegionState=undefined;t.clear.trigger('click');
 assert.equal(t.tach.value,raw,'Unknown child preserved');assert.equal(t.ngang.value,'');
}
{
 const t=build();t.tach.value='different active source';t.clear.trigger('click');
 assert.equal(t.tach.value,'different active source','Never clear a different source');
}
{
 const t=build();t.ngangFrame.contentWindow.forceHold=true;t.clear.trigger('click');
 assert.equal(t.ngang.value,raw,'Explicit unsafe/busy child preserved');
}
{
 const t=build();t.ngangFrame.contentWindow.getUnifiedAutoRegionState=()=>({schema:'KTS_AUTO_REGION_IDLE_V2',engine:'WRONG',sharedRawClearSafe:true});t.clear.trigger('click');
 assert.equal(t.ngang.value,raw,'Wrong engine preserved');
}
for(const folder of [path.resolve(__dirname,'..'),path.resolve(process.env.NGANG_ROOT||path.resolve(__dirname,'../../ngang'))]){
 const html=fs.readFileSync(path.join(folder,'index.html'),'utf8');
 const probe=html.match(/window\.getUnifiedAutoRegionState=function\(\)\{[\s\S]*?\n\};/);
 assert.ok(probe,'Shipping child capability exists');
 const ctx={window:{},engineSha:()=> 'TEST_ENGINE',inputEl:{value:raw},outputEl:{value:''},outputRecords:[],workingLedger:null,undoStack:[],clearedUndoDetached:false,inputSyncTimer:null,unifiedClipboardPending:0};
 vm.runInNewContext(probe[0],ctx,{timeout:1000});
 const read=()=>ctx.window.getUnifiedAutoRegionState().sharedRawClearSafe;
 assert.equal(read(),true,'Raw-only copied source is safe');
 ctx.outputEl.value='result';assert.equal(read(),false);ctx.outputEl.value='';
 ctx.outputRecords.push({});assert.equal(read(),false);ctx.outputRecords=[];
 ctx.workingLedger={};assert.equal(read(),false);ctx.workingLedger=null;
 ctx.undoStack.push({});assert.equal(read(),false);ctx.undoStack=[];
 ctx.inputSyncTimer=1;assert.equal(read(),false);ctx.inputSyncTimer=null;
 ctx.unifiedClipboardPending=1;assert.equal(read(),false);ctx.unifiedClipboardPending=0;
}
console.log('SHARED CLEAR NOTIFICATION AND CHILD SAFETY: PASS — exactLedger,unknown,differentSource,busy,wrongEngine,actualChildReadOnlyPredicates');
