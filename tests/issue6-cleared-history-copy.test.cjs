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
for(const folder of [path.resolve(__dirname,'..'),path.resolve(process.env.NGANG_ROOT||path.resolve(__dirname,'../../ngang'))]){
 const html=fs.readFileSync(path.join(folder,'index.html'),'utf8');
 const scope=html.match(/function validUndoScope\(s\)\{[\s\S]*?\n\}/);
 const probe=html.match(/window\.getUnifiedAutoRegionState=function\(\)\{[\s\S]*?\n\};/);
 assert.ok(scope&&probe,'Use actual shipping scope validator and capability');
 function scenario(history,explicitlyCleared){
  const t=build();
  const ctx={window:{},engineSha:()=> 'TEST_ENGINE',inputEl:t.tach,outputEl:{value:''},outputRecords:[],workingLedger:null,undoStack:history,clearedUndoDetached:explicitlyCleared,inputSyncTimer:null,unifiedClipboardPending:0};
  vm.runInNewContext(scope[0]+';'+probe[0],ctx,{timeout:1000});
  t.tachFrame.contentWindow.getUnifiedAutoRegionState=ctx.window.getUnifiedAutoRegionState;
  t.clear.trigger('click');return {t,ctx};
 }
 const snapshot={scope:{schema:'KTS_UNDO_SCOPE_V1',region:'mn',date:'2026-12-02'},input:'original source',output:'original result'};
 const ok=scenario([snapshot],true);
 console.log(JSON.stringify({case:'CLEARED_SCOPED_UNDO_PLUS_NEW_RAW_COPY',folder:path.basename(folder),rawCleared:ok.t.tach.value==='',historyRetained:ok.ctx.undoStack.length===1}));
 assert.equal(ok.t.tach.value,'','A copied raw input must clear after explicit Clear even if validated detached Undo from earlier use remains');
 assert.equal(ok.ctx.undoStack[0],snapshot,'Never discard or rewrite historical recovery');
 assert.equal(ok.ctx.window.getUnifiedAutoRegionState().idle,true,'Preserved qualified history must not keep blocking automatic region');
 const unknown=scenario([{}],true);assert.equal(unknown.t.tach.value,raw,'Unknown history remains protected');
 const active=scenario([snapshot],false);assert.equal(active.t.tach.value,raw,'History not explicitly cleared remains protected');
}
console.log('CLEARED SCOPED HISTORY RAW COPY: PASS');
