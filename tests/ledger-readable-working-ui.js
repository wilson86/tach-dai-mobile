"use strict";
// DOM/browser-contract test for hiding raw exact-ledger JSON. Native Node only,
// no network/production data. Both app variants use the exact same contract.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/i)[1].split("loadSettings();")[0];
const calendar=fs.readFileSync(path.join(root,"station_calendar.generated.js"),"utf8");
const engine=fs.readFileSync(path.join(root,"business_engine.generated.js"),"utf8");
const els=Object.create(null), clipboard={value:""};
function element(tag="div"){
 const node={tag,children:[],events:{},value:"",textContent:"",className:"",checked:false,disabled:false,style:{},
   selectionStart:0,selectionEnd:0,
   classList:{add(v){node.className+=" "+v}},
   addEventListener(name,cb){node.events[name]=cb},
   appendChild(n){this.children.push(n);n.parentNode=this},
   append(...xs){for(const x of xs)this.appendChild(x)},
   replaceChildren(...xs){this.children=[];this.append(...xs)},
   setAttribute(){},removeAttribute(){},focus(){},select(){},remove(){},
   setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}
 };
 return node;
}
const dom={
 getElementById(id){return els[id]||(els[id]=element(id))},
 createElement:element,body:{appendChild(){}},execCommand(){return true},addEventListener(){}
};
const storage=new Map();
const ctx={
 console,Date,Set,Map,JSON,String,Number,Math,RegExp,Error,Array,Object,Promise,
 navigator:{clipboard:{async writeText(value){clipboard.value=value}}},
 localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){storage.set(k,v)},removeItem(k){storage.delete(k)}},
 document:dom,
 setTimeout(){},clearTimeout(){}
};
ctx.globalThis=ctx;ctx.window=ctx;
vm.createContext(ctx);
vm.runInContext(calendar+"\n"+engine+"\n"+script+
 "\nglobalThis.__api={run,initGroupedResults,cutSelectedOutput,copyLedgerWork,parseExactOutputLedger,restorePersistedExactOutputLedger,serializeExactOutputLedger,renderLedgerWork,records:()=>outputRecords.map(r=>({...r})),input:inputEl,output:outputEl,region:regionEl,date:dateEl,undo:()=>document.getElementById('undoBtn').events.click()};",ctx);
const p=ctx.__api;
const groups=()=>els.resultGroups.children;
// The source pane now displays the original ticket; surviving result rows stay
// in the lower grouped checkboxes. Ngang intentionally has a different row count.
async function main(){
 p.initGroupedResults();
 p.region.value="mn";p.date.value="2026-10-15";
 p.input.value="2d 89 98 b5n dx2,5n";p.run();
 const original=p.input.value,initialOutput=p.output.value;
 const initial=p.records().filter(r=>r.alive).length;
 assert.ok(initial>=3);
 const first=groups()[0].children[1].children[0];
 first.checked=true;first.events.change();
 await p.cutSelectedOutput();
 const rawLedger=p.input.value,remaining=p.output.value;
 assert.ok(rawLedger.startsWith("[[KTS_EXACT_OUTPUT_LEDGER_V1]]\n"));
 assert.equal(p.records().filter(r=>r.alive).length,initial-1);
 assert.equal(p.input.style.display,"none","internal ledger stays hidden");
 assert.equal(els.ledgerSourceView.value,original,"source retains exact original");
 assert.equal(els.ledgerWork.style.display,"");
 assert.equal(els.sourceCutBtn.style.display,"none","protected source cannot be cut");
 const parsed=p.parseExactOutputLedger(rawLedger);
 const key=parsed.app==="tach-dai-mobile"?"tachDaiMobileExactOutputLedgerV1":"tachDaiNgangExactOutputLedgerV1";
 assert.equal(storage.get(key),rawLedger);
 await els.ledgerCopyOriginal.events.click();
 assert.equal(clipboard.value,original);
 p.run();assert.equal(p.output.value,remaining,"rerun retains exact surviving rows");
 await els.clearBtn.events.click();
 assert.equal(p.input.value,"");assert.equal(storage.has(key),false);
 p.undo();
 assert.equal(p.input.value,rawLedger);assert.equal(p.output.value,remaining);
 assert.equal(storage.get(key),rawLedger,"Undo recovers persisted partial ledger");
 assert.equal(els.ledgerSourceView.value,original);
 p.undo();
 assert.equal(p.input.value,original);assert.equal(p.output.value,initialOutput);
 assert.equal(els.ledgerWork.style.display,"none");
 console.log("READABLE SOURCE + EXACT LEDGER COPY CUT CLEAR UNDO: PASS");
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
