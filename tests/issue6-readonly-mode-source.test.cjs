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
  return {contentDocument:{getElementById(id){return id==="input"?el:null}},
    contentWindow:win,addEventListener(){}};
}
function build({tachValue=raw,ngangValue=raw,sessionValue=raw,davongValue=raw,davongReadOnly=false}={}){
  const tach=input(tachValue),ngang=input(ngangValue),davong=input(davongValue);
  davong.readOnly=davongReadOnly;
  const tachFrame=makeFrame(tach),ngangFrame=makeFrame(ngang);
  const store=new Map([["KTS_UNIFIED_SHARED_INPUT_V1",sessionValue]]);
  const sessionStorage={getItem(k){return store.get(k)||null},
    setItem(k,v){store.set(k,String(v))}};
  let mode="tach";
  const tabs=input("");
  const doc={readyState:"complete",
    getElementById(id){return {tachFrame,ngangFrame,dvInput:davong}[id]||null;},
    querySelector(selector){
      if(selector===".tab.active")return {dataset:{mode}};
      if(selector===".tabs")return tabs;
      return null;
    }};
  const context={document:doc,sessionStorage,console,
    setTimeout(fn){fn();},Date,Math};
  vm.runInNewContext(install,context,{timeout:5000});
  return {tach,ngang,davong,tachFrame,ngangFrame,store,tabs,
    setMode(next){mode=next;},shared(){return store.get("KTS_UNIFIED_SHARED_INPUT_V1")}};
}
// Shipping DV render marks active ledger source readOnly; no real money or native UI proof here.
const protectedRaw='SYNTHETIC_OWN_MODE_LEDGER_SOURCE';
const runtime=build();runtime.davong.readOnly=true;runtime.davong.value=protectedRaw;
runtime.tach.value=newer;runtime.tach.trigger('input');
const startup=build({sessionValue:newer,davongValue:protectedRaw,davongReadOnly:true});
const refresh=build();refresh.setMode('davong');refresh.davong.readOnly=true;refresh.davong.value=protectedRaw;refresh.tabs.trigger('click');
const positive=build();positive.tach.value=newer;positive.tach.trigger('input');
const observed={runtimePreserved:runtime.davong.value===protectedRaw,startupPreserved:startup.davong.value===protectedRaw,
 protectedRefreshNotPublished:refresh.shared()===raw&&refresh.tach.value===raw&&refresh.ngang.value===raw,
 ordinaryRawSharing:positive.davong.value===newer&&positive.ngang.value===newer};
console.log(JSON.stringify({case:'READONLY_MODE_SOURCE_ISOLATION',observed}));
assert.equal(observed.runtimePreserved,true,'Runtime shared publication must not overwrite a mode-owned read-only source');
assert.equal(observed.startupPreserved,true,'Startup attach must preserve restored mode-owned read-only source');
assert.equal(observed.protectedRefreshNotPublished,true,'A protected source changing internally is not shared raw authority on tab refresh');
assert.equal(observed.ordinaryRawSharing,true,'Ordinary editable raw sharing remains');
console.log('READONLY MODE SOURCE ISOLATION: PASS');
