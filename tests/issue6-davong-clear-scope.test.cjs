"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const U=require("../app/unified-core.js");
const src=fs.readFileSync(path.join(__dirname,"../app/unified-core.js"),"utf8");
const from=src.indexOf(";(function installDaVongCheckboxUx(){");
const until=src.indexOf("// Unified source-input authority:",from);
assert.ok(from>0&&until>from);
const code=src.slice(from,until);
const sample="3d 12 32 42 52 dx5n";
const detailed="──── 12 đá (3) ────\n3d 12 32 dx5n\n3d 12 42 dx5n\n3d 12 52 dx5n\n"+
 "\n──── 32 đá (2) ────\n3d 32 42 dx5n\n3d 32 52 dx5n\n"+
 "\n──── 42 đá (1) ────\n3d 42 52 dx5n";
const originalRows=[
 "3d 12 32 dx 5n","3d 12 42 dx 5n","3d 12 52 dx 5n",
 "3d 32 42 dx 5n","3d 32 52 dx 5n","3d 42 52 dx 5n"];
function setup(existingStorage=new Map(),clipboardFailure=false){
 const nodes=Object.create(null);
 function element(tag="div",id=""){
  const node={tag,id,children:[],events:Object.create(null),style:{},value:"",
   checked:false,disabled:false,textContent:"",className:"",selectionStart:0,selectionEnd:0,
   innerHTMLValue:"",attributes:Object.create(null),
   addEventListener(type,fn){(this.events[type]||=[]).push(fn)},
   async click(){for(const fn of this.events.click||[])await fn({target:this})},
   emit(type){for(const fn of this.events[type]||[])fn({target:this})},
   appendChild(x){this.children.push(x);x.parentNode=this;return x},
   append(...xs){for(const x of xs)this.appendChild(x)},
   insertBefore(x,before){const at=this.children.indexOf(before);this.children.splice(at<0?this.children.length:at,0,x);x.parentNode=this;return x},
   replaceChildren(...xs){this.children=[];this.append(...xs)},
   setAttribute(k,v){this.attributes[k]=v},
   remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this)},
   focus(){},select(){this.selectionStart=0;this.selectionEnd=this.value.length},
   replaceWith(other){other.parentNode=this.parentNode;if(this.parentNode){
     const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children[i]=other;
    }if(this.id){other.id=this.id;nodes[this.id]=other}},
   cloneNode(){const cloned=element(this.tag,this.id);cloned.textContent=this.textContent;cloned.className=this.className;return cloned}
  };
  Object.defineProperty(node,"id",{get(){return this._id||""},set(next){this._id=next;if(next)nodes[next]=this}});
  if(id)node.id=id;
  Object.defineProperty(node,"innerHTML",{get(){return this.innerHTMLValue},set(value){
   this.innerHTMLValue=value;
   for(const m of String(value).matchAll(/id="([^"]+)"/g)){
     if(!nodes[m[1]])nodes[m[1]]=element("div",m[1]);
   }
  }});
  if(id)nodes[id]=node;return node;
 }
 const host=element("div");
 for(const id of ["dvInput","dvOutput","dvRun","dvCutSelection","dvSelectAllOutput",
   "dvCopy","dvUndo","dvClear","dvSourceCopy","dvSourceCut","dvSelectAllInput",
   "dvRegion","dvDate","dvResultLabel","dvStatus"]){
   host.appendChild(element("div",id));
 }
 nodes.dvInput.value=sample;nodes.dvOutput.value="";
 nodes.dvRegion.value="mn";nodes.dvDate.value="2026-10-15";
 const doc={readyState:"complete",head:element("head"),body:element("body"),
  getElementById(id){return nodes[id]||null;},createElement:element};
 const store={getItem(k){return existingStorage.get(k)||null},setItem(k,v){existingStorage.set(k,String(v))},
  removeItem(k){existingStorage.delete(k)}};
 let written="";
 const navigator={clipboard:{async writeText(v){if(clipboardFailure)throw Error("denied");written=String(v)}}};
 const ctx={document:doc,localStorage:store,sessionStorage:{getItem(){return sample}},
  navigator,console,Date,Math,JSON,Set,Map,Array,String,RegExp,Error,
  window:null,KTS_UNIFIED:U};ctx.window=ctx;
 // The app shell's business transform runs before this UI's post-run observer.
 nodes.dvRun.addEventListener("click",()=>{
   if(ctx.KTS_DV_UI?.beforeRun?.())return;
   if(nodes.dvInput.value){
     const result=U.transformDaVongText(nodes.dvInput.value,{
       normalizeInput:s=>String(s).trim(),validateCheckOnlyLine(){},
       processLine:s=>[s]
     },"mn",[]);
     assert.equal(result.ok,true);
     ctx.KTS_DV_UI?.noteGeneratedSource?.(result.blocks,nodes.dvInput.value);
     nodes.dvOutput.value=result.display_output;
   }else nodes.dvOutput.value="";
 });
 nodes.dvClear.addEventListener("click",()=>{
  ctx.KTS_DV_UI?.beforeClear?.();nodes.dvInput.value="";nodes.dvOutput.value="";
 });
 vm.runInNewContext(code,ctx,{timeout:5000});
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 return {nodes,ctx,store,backing:existingStorage,getCopied:()=>written,wait};
}
// Existing owned DOM fixture; actual shipping IIFE and handlers, not native browser evidence.
async function main(){
 const x=setup();await x.nodes.dvRun.click();await x.wait();
 const before={input:x.nodes.dvInput.value,output:x.nodes.dvOutput.value};
 assert.equal(x.ctx.KTS_DV_UI.getAutoRegionState().idle,false,'Active result holds');
 await x.nodes.dvClear.click();await x.wait();
 assert.equal(x.nodes.dvInput.value,'');assert.equal(x.nodes.dvOutput.value,'');
 assert.equal(x.nodes.dvUndo.disabled,false,'Snapshot retained');
 assert.equal(x.ctx.KTS_DV_UI.getAutoRegionState().idle,true,'Explicit clear detaches verified scoped Undo');
 x.nodes.dvRegion.value='mt';await x.nodes.dvUndo.click();
 assert.equal(x.nodes.dvInput.value,'');assert.equal(x.nodes.dvOutput.value,'');
 assert.equal(x.nodes.dvUndo.disabled,false,'Wrong-region refusal keeps snapshot');
 x.nodes.dvRegion.value='mn';await x.nodes.dvUndo.click();
 assert.equal(x.nodes.dvInput.value,before.input);assert.equal(x.nodes.dvOutput.value,before.output);
 await x.nodes.dvClear.click();x.nodes.dvDate.value='2026-10-16';await x.nodes.dvUndo.click();
 assert.equal(x.nodes.dvInput.value,'');assert.equal(x.nodes.dvUndo.disabled,false);
 x.nodes.dvDate.value='2026-10-15';await x.nodes.dvUndo.click();
 assert.equal(x.nodes.dvInput.value,before.input);assert.equal(x.nodes.dvOutput.value,before.output);
 await x.nodes.dvClear.click();x.nodes.dvInput.value='new text';x.nodes.dvInput.emit('input');
 x.nodes.dvInput.value='';x.nodes.dvInput.emit('input');
 assert.equal(x.ctx.KTS_DV_UI.getAutoRegionState().idle,false,'Typing/deletion is not explicit Clear');
 const cut=setup();await cut.nodes.dvRun.click();await cut.wait();
 const box=cut.nodes.dvTapResultList.children[0].children[1].children[0];
 box.checked=true;box.emit('change');await cut.nodes.dvCutSelection.click();
 const key='KTS_DAVONG_WORKING_ROWS_V1',legacy=JSON.parse(cut.store.getItem(key));
 for(const item of legacy.undo)delete item.scope;
 cut.store.setItem(key,JSON.stringify(legacy));
 const loaded=setup(cut.backing);await loaded.nodes.dvClear.click();
 assert.equal(loaded.ctx.KTS_DV_UI.getAutoRegionState().idle,false,'Unknown legacy Undo remains fail-closed');
 console.log('DAVONG CLEAR SCOPED UNDO: PASS — explicitClear,activeHold,crossRegion,crossDate,exactRecovery,typedDeletion,legacyHold');
}
main().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
