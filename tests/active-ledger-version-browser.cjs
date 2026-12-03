'use strict';
// Actual installed Chromium, isolated localhost profile, synthetic wagers only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),ngang=process.env.NGANG_ROOT||path.resolve(root,'../kts-ngang-1022-reference');
const chrome=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const A=require('../app/auto-region.js'),assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const reports=[],exceptions=[];let proc,ws,server;
let baseline=false;
const oldMobile=process.env.OLD_MOBILE_ROOT,oldNgang=process.env.OLD_NGANG_ROOT;
if(!oldMobile||!oldNgang)throw Error('BASELINE_ROOTS_REQUIRED');
if(!/^C:/i.test(os.tmpdir()))throw Error('C_PROFILE_REQUIRED');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'kts-active-ledger-'));
async function main(){
 server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),parts=u.pathname.split('/').filter(Boolean);
  const dir=parts.shift()==='tach-dai-mobile'?(baseline?oldMobile:root):u.pathname.startsWith('/tach-dai-ngang/')?(baseline?oldNgang:ngang):null;
  if(!dir){res.writeHead(404).end();return}
  let name=parts.join('/');if(!name||u.pathname.endsWith('/'))name+=(name?'/':'')+'index.html';
  const file=path.resolve(dir,name);
  if(!file.startsWith(dir+path.sep)){res.writeHead(403).end();return}
  try{const bytes=fs.readFileSync(file);res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript':file.endsWith('.json')||file.endsWith('.webmanifest')?'application/json':file.endsWith('.png')?'image/png':'text/html; charset=utf-8'});res.end(bytes)}
  catch(_){res.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 proc=cp.spawn(chrome,['--headless=new','--disable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 const portFile=path.join(profile,'DevToolsActivePort');
 for(let i=0;i<200&&!fs.existsSync(portFile);i++)await delay(50);
 let port;for(let i=0;i<100&&!port;i++){try{port=fs.readFileSync(portFile,'utf8').split('\n')[0]}catch(_){}if(!port)await delay(50)}
 const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let seq=0;const pending=new Map();
 ws.onmessage=e=>{const v=JSON.parse(e.data);if(v.method==='Runtime.exceptionThrown'){exceptions.push(v.params);console.error('PAGE_EXCEPTION '+JSON.stringify(v.params));}if(v.id&&pending.has(v.id)){const p=pending.get(v.id);pending.delete(v.id);v.error?p.reject(Error(JSON.stringify(v.error))):p.resolve(v.result)}};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(100)}throw Error('WAIT_TIMEOUT '+expression)};
 const check=async(name,expr)=>{const result=await evaluate(expr);assert.equal(result,true,name+': '+JSON.stringify(result));reports.push({name,pass:true});console.log('PASS '+name)};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');
 await call('Emulation.setTimezoneOverride',{timezoneId:'America/Los_Angeles'});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const NativeDate=Date;window.__qaClock=NativeDate.parse('2026-10-15T08:00:00Z');
   window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.parent===window?window.__qaClock:window.parent.__qaClock]))}static now(){return window.parent===window?window.__qaClock:window.parent.__qaClock}};
 `});

 const key='KTS_DAVONG_WORKING_ROWS_V1';
 const origin='  SYNTHETIC_SOURCE_A\n\nSYNTHETIC_SOURCE_B\nSYNTHETIC_SOURCE_C  ';
 const rows=['A','B','C'].map((label,i)=>({id:'r'+i,groupId:'g'+i,text:'SYNTHETIC_SOURCE_'+label,alive:i!==0,sourceLine:[1,3,4][i]}));
 const groups=rows.map((r,i)=>({id:'g'+i,type:'plain',key:'',rowIds:[r.id]}));
 const before={scope:{schema:'KTS_UNDO_SCOPE_V1',region:'mn',date:'2026-10-15'},origin,input:origin,
  output:'SYNTHETIC_SOURCE_A\nSYNTHETIC_SOURCE_B\nSYNTHETIC_SOURCE_C',rows:rows.map(r=>({...r,alive:true})),
  groups,selected:['r0'],ledgerActive:true,sourceRegion:'mn',sourceDate:'2026-10-15',originalChatText:origin};
 const seed={schema:key,app:'tach-dai-davong',engine:'046935677f9d88468b71246410444c27435c72e1415aeb359c799452584c36eb',
  origin,raw_original:origin,region:'mn',date:'2026-10-15',rows,groups,undo:[before]};
 const originURL='http://127.0.0.1:'+server.address().port;
 const url=originURL+'/tach-dai-mobile/app/';
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
  if(location.origin===${JSON.stringify(originURL)}){
   if(!localStorage.getItem('QA_ACTIVE_LEDGER_SEEDED')){
    localStorage.setItem(${JSON.stringify(key)},${JSON.stringify(JSON.stringify(seed))});
    localStorage.setItem('QA_ACTIVE_LEDGER_SEEDED','1');
   }
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__fixtureClipboard=String(text)}}});
  }`});
 const ready="!!window.KTS_DV_UI&&['tachFrame','ngangFrame'].every(id=>document.getElementById(id).contentWindow?.getUnifiedAutoRegionState)";
 const rawCheck="document.getElementById('dvInput').value==="+JSON.stringify(origin);
 const output=()=>evaluate("document.getElementById('dvOutput').value");
 const savedBytes=()=>evaluate("localStorage.getItem("+JSON.stringify(key)+")");
 async function updateVersion(old){
  baseline=old;
  await evaluate("navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.update())))");
  const versions=old?['v2.0.33-','v1.0.31-','v1.0.22-']:['v2.0.36-','v1.0.33-','v1.0.26-'];
  await wait("navigator.serviceWorker.getRegistrations().then(rs=>{for(const r of rs)r.waiting?.postMessage({type:'SKIP_WAITING'});return caches.keys().then(ks=>"+JSON.stringify(versions)+".every(v=>ks.some(k=>k.includes(v))))})");
  await call('Page.reload');await wait(ready);
 }
 await call('Page.navigate',{url});await wait(ready);
 await wait("navigator.serviceWorker.getRegistrations().then(rs=>rs.length===3&&rs.every(r=>!!r.active))");
 await check('new candidate restores active rows and exact raw before version changes',
  rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_B\\nSYNTHETIC_SOURCE_C'&&document.getElementById('dvInput').readOnly===true");
 const initialBytes=await savedBytes();
 assert.equal(initialBytes,JSON.stringify(seed));
 await updateVersion(true);
 await check('released baseline retains active ledger bytes and source after rollback',
  rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_B\\nSYNTHETIC_SOURCE_C'&&localStorage.getItem("+JSON.stringify(key)+")==="+JSON.stringify(initialBytes));
 await evaluate("(()=>{const box=document.querySelector('#dvTapResultList input[type=checkbox]');if(!box)throw Error('ACTIVE_ROW_BOX_MISSING');box.checked=true;box.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('dvCutSelection').click();return true})()");
 await wait("document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_C'");
 const legacyBytes=await savedBytes();
 assert.equal(JSON.parse(legacyBytes).undo.at(-1).scope,undefined);
 await updateVersion(false);
 await check('re-upgrade keeps exact active legacy storage and raw before Undo',
  rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_C'&&localStorage.getItem("+JSON.stringify(key)+")==="+JSON.stringify(legacyBytes));
 await evaluate("document.getElementById('dvUndo').click()");
 await check('same-source legacy Undo restores only the last cut without recomputing source',
  rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_B\\nSYNTHETIC_SOURCE_C'");
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await call('Page.reload');await wait(ready);
 await check('offline re-upgrade restores active ledger with current paired review identities',
  rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_B\\nSYNTHETIC_SOURCE_C'&&document.body.textContent.includes('Unified 1.0.26')&&document.getElementById('tachFrame').contentDocument.body.textContent.includes('v2.0.36')&&document.getElementById('ngangFrame').contentDocument.body.textContent.includes('v1.0.33')");
 const currentData=JSON.parse(await savedBytes()),bad=structuredClone(currentData);
 bad.undo=[structuredClone(before)];bad.undo[0].groups[0].rowIds=null;
 const badBytes=JSON.stringify(bad);
 await evaluate("localStorage.setItem("+JSON.stringify(key)+","+JSON.stringify(badBytes)+")");
 await call('Page.reload');await wait(ready);
 await evaluate("document.getElementById('dvUndo').click()");
 await check('malformed nested Undo remains held without altering active source or stored bytes',
  rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_B\\nSYNTHETIC_SOURCE_C'&&localStorage.getItem("+JSON.stringify(key)+")==="+JSON.stringify(badBytes));
 for(const variant of ['text','sourceLine','scope']){
  const forged=structuredClone(currentData);forged.undo=[structuredClone(before)];delete forged.undo[0].scope;
  if(variant==='text')forged.undo[0].rows[1].text='FOREIGN_SAME_RAW';
  else if(variant==='sourceLine')forged.undo[0].rows[1].sourceLine=99;
  else forged.undo[0].sourceRegion='mb';
  const bytes=JSON.stringify(forged);
  await evaluate("localStorage.setItem("+JSON.stringify(key)+","+JSON.stringify(bytes)+")");
  await call('Page.reload');await wait(ready);await evaluate("document.getElementById('dvUndo').click()");
  await check('legacy '+variant+' mismatch remains held with exact raw/active ledger bytes',
   rawCheck+"&&document.getElementById('dvOutput').value==='SYNTHETIC_SOURCE_B\\nSYNTHETIC_SOURCE_C'&&localStorage.getItem("+JSON.stringify(key)+")==="+JSON.stringify(bytes));
 }
 await check('new active ledger flow raises no uncaught page exceptions',JSON.stringify(exceptions.length===0));
 console.log(JSON.stringify({pass:reports.length,fail:0,scope:'SYNTHETIC_ACTIVE_LEDGER_ONLY_NOT_MONEY_OR_HUMAN_UAT',profile,report:reports}));
 await call('Browser.close').catch(()=>{});
}
main().catch(e=>{console.error(e.stack);console.error(JSON.stringify({pass:reports.length,fail:1,profile,report:reports}));process.exitCode=1}).finally(()=>{if(ws)ws.close();if(proc)proc.kill();if(server)server.close()});
