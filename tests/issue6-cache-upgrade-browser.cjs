'use strict';
// Actual installed Chromium, isolated localhost profile, synthetic wagers only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),ngang=process.env.NGANG_ROOT||path.resolve(root,'../kts-ngang-1022-reference');
const chrome=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const A=require('../app/auto-region.js'),assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const reports=[];let proc,ws,server;
let baseline=true;
const oldMobile=process.env.OLD_MOBILE_ROOT,oldNgang=process.env.OLD_NGANG_ROOT;
if(!oldMobile||!oldNgang)throw Error('BASELINE_ROOTS_REQUIRED');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'kts-auto-region-'));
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
 ws.onmessage=e=>{const v=JSON.parse(e.data);if(v.method==='Runtime.exceptionThrown')console.error('PAGE_EXCEPTION '+JSON.stringify(v.params));if(v.id&&pending.has(v.id)){const p=pending.get(v.id);pending.delete(v.id);v.error?p.reject(Error(JSON.stringify(v.error))):p.resolve(v.result)}};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(100)}throw Error('WAIT_TIMEOUT '+expression)};
 const check=async(name,expr)=>{const result=await evaluate(expr);assert.equal(result,true,name+': '+JSON.stringify(result));reports.push({name,pass:true});console.log('PASS '+name)};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');
 await call('Emulation.setTimezoneOverride',{timezoneId:'America/Los_Angeles'});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const NativeDate=Date;window.__qaClock=NativeDate.parse('2026-12-02T01:00:00Z');
   window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.parent===window?window.__qaClock:window.parent.__qaClock]))}static now(){return window.parent===window?window.__qaClock:window.parent.__qaClock}};
 `});
 const url='http://127.0.0.1:'+server.address().port+'/tach-dai-mobile/app/';
 const ready=`!!window.KTS_DV_UI&&['tachFrame','ngangFrame'].every(id=>document.getElementById(id).contentWindow?.getUnifiedAutoRegionState)`;

 await call('Page.navigate',{url});await wait(ready);
 await wait(`navigator.serviceWorker.getRegistrations().then(rs=>rs.length===3&&rs.every(r=>!!r.active))`);
 await evaluate(`prepareOfflineEngine();localStorage.setItem('ISSUE6_STORAGE_SENTINEL','preserve');sessionStorage.setItem('ISSUE6_SESSION_SENTINEL','preserve')`);
 await check('old release warmed with all three real caches',`caches.keys().then(ks=>['v2.0.33-','v1.0.31-','v1.0.22-'].every(v=>ks.some(k=>k.includes(v))))`);
 baseline=false;
 await evaluate(`navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.update())))`);
 await wait(`navigator.serviceWorker.getRegistrations().then(rs=>{for(const r of rs)r.waiting?.postMessage({type:'SKIP_WAITING'});return caches.keys().then(ks=>['v2.0.34-','v1.0.32-','v1.0.23-'].every(v=>ks.some(k=>k.includes(v))))})`);
 await call('Page.reload');await wait(ready);
 await check('updated shell and both children expose V2 capability',`KTS_AUTO_REGION.SCHEMA==='KTS_AUTO_REGION_IDLE_V2'&&['tachFrame','ngangFrame'].every(id=>$(id).contentWindow.getUnifiedAutoRegionState().schema===KTS_AUTO_REGION.SCHEMA)`);
 await check('upgrade preserves localStorage and sessionStorage',`localStorage.getItem('ISSUE6_STORAGE_SENTINEL')==='preserve'&&sessionStorage.getItem('ISSUE6_SESSION_SENTINEL')==='preserve'`);
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await call('Page.reload');await wait(ready);
 await check('offline upgrade versions coherent across all four surfaces',`document.body.textContent.includes('Unified 1.0.23')&&$('tachFrame').contentDocument.body.textContent.includes('v2.0.34')&&$('ngangFrame').contentDocument.body.textContent.includes('v1.0.32')&&KTS_DV_UI.getAutoRegionState().schema===KTS_AUTO_REGION.SCHEMA`);
 await evaluate(`$('autoRegion').checked=true;$('sharedToday').checked=true;window.__qaClock=Date.parse('2026-12-02T09:30:00Z');checkAutoRegion()`);
 await check('offline upgraded timer controller synchronizes fixed GMT+7',`$('sharedRegion').value==='mt'&&['tachFrame','ngangFrame'].every(id=>$(id).contentDocument.getElementById('region').value==='mt')`);

 await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 baseline=true;
 await evaluate(`navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.update())))`);
 await wait(`navigator.serviceWorker.getRegistrations().then(rs=>{for(const r of rs)r.waiting?.postMessage({type:'SKIP_WAITING'});return caches.keys().then(ks=>['v2.0.33-','v1.0.31-','v1.0.22-'].every(v=>ks.some(k=>k.includes(v))))})`);
 await call('Page.reload');await wait(ready);
 await check('fixture rollback restores original paired capabilities',`KTS_AUTO_REGION.SCHEMA==='KTS_AUTO_REGION_IDLE_V1'&&['tachFrame','ngangFrame'].every(id=>$(id).contentWindow.getUnifiedAutoRegionState().schema===KTS_AUTO_REGION.SCHEMA)`);
 await check('fixture rollback retains both storage sentinels',`localStorage.getItem('ISSUE6_STORAGE_SENTINEL')==='preserve'&&sessionStorage.getItem('ISSUE6_SESSION_SENTINEL')==='preserve'`);
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await call('Page.reload');await wait(ready);
 await check('fixture rollback serves original versions offline',`document.body.textContent.includes('Unified 1.0.22')&&$('tachFrame').contentDocument.body.textContent.includes('v2.0.33')&&$('ngangFrame').contentDocument.body.textContent.includes('v1.0.31')`);
 console.log(JSON.stringify({pass:reports.length,fail:0,report:reports}));
 await call('Browser.close').catch(()=>{});
}
main().catch(e=>{console.error(e.stack);console.error(JSON.stringify({pass:reports.length,fail:1,report:reports}));process.exitCode=1}).finally(()=>{if(ws)ws.close();if(proc)proc.kill();if(server)server.close()});
