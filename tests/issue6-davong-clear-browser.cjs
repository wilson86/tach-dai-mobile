'use strict';
// Actual installed Chromium, isolated localhost profile, synthetic wagers only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),ngang=process.env.NGANG_ROOT||path.resolve(root,'../kts-ngang-1022-reference');
const chrome=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const A=require('../app/auto-region.js'),assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const reports=[];let proc,ws,server;
const profile=fs.mkdtempSync(path.join(root,'..','davong-browser-fixture-'));
async function main(){
 server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),parts=u.pathname.split('/').filter(Boolean);
  const dir=parts.shift()==='tach-dai-mobile'?root:u.pathname.startsWith('/tach-dai-ngang/')?ngang:null;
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
 await evaluate(`document.querySelector('[data-mode="davong"]').click();$('autoRegion').checked=true;saveAutoSettings();checkAutoRegion()`);
 await evaluate(`$('dvInput').value='3d 00 11 22 dx 4n';$('dvInput').dispatchEvent(new Event('input',{bubbles:true}));$('dvRun').click();new Promise(r=>setTimeout(r,50))`);
 await check('actual input event synchronizes three raw source views',`['tachFrame','ngangFrame'].every(id=>$(id).contentDocument.getElementById('input').value===$('dvInput').value)`);
 await evaluate(`window.__beforeDv={input:$('dvInput').value,output:$('dvOutput').value};window.__qaClock=Date.parse('2026-12-02T09:30:00Z');new Promise(r=>setTimeout(r,1200))`);
 await check('active Da Vong source/results hold boundary and retain bytes',`$('sharedRegion').value==='mn'&&$('dvInput').value===__beforeDv.input&&$('dvOutput').value===__beforeDv.output`);
 await evaluate(`$('dvClear').click();new Promise(r=>setTimeout(r,1400))`);
 console.log('CLEAR_OBSERVATION '+JSON.stringify(await evaluate(`({region:$('sharedRegion').value,status:$('autoRegionStatus').textContent,dv:KTS_DV_UI.getAutoRegionState(),session:sessionStorage.getItem('KTS_UNIFIED_SHARED_INPUT_V1'),child:['tachFrame','ngangFrame'].map(id=>({id,input:$(id).contentDocument.getElementById('input').value,state:$(id).contentWindow.getUnifiedAutoRegionState()}))})`)));
 const synced=`['tachFrame','ngangFrame'].every(id=>$(id).contentDocument.getElementById('region').value==='mt'&&$(id).contentDocument.getElementById('date').value==='2026-12-02')&&$('dvRegion').value==='mt'&&$('dvDate').value==='2026-12-02'`;
 await check('explicit Da Vong Clear lets installed timer synchronize without F5',`$('sharedRegion').value==='mt'&&${synced}&&$('sharedRegion').disabled`);
 await evaluate(`$('dvUndo').click()`);
 await check('wrong-scope Undo leaves blank state and snapshot available',`!$('dvInput').value&&!$('dvOutput').value&&!$('dvUndo').disabled&&$('dvStatus').textContent.includes('Hoàn tác đang giữ dữ liệu')`);
 await evaluate(`$('autoRegion').checked=false;$('autoRegion').dispatchEvent(new Event('change'));$('sharedRegion').value='mn';syncSharedSettings();$('dvUndo').click();new Promise(r=>setTimeout(r,50))`);
 await check('returning to original scope recovers exact original source/results',`$('dvInput').value===__beforeDv.input&&$('dvOutput').value===__beforeDv.output&&!$('sharedRegion').disabled`);
 console.log(JSON.stringify({pass:reports.length,fail:0,profile,source:'new-followup-only',report:reports}));await call('Browser.close').catch(()=>{});
}
main().catch(e=>{console.error(e.stack);console.error(JSON.stringify({pass:reports.length,fail:1,profile,report:reports}));process.exitCode=1}).finally(()=>{if(ws)ws.close();if(proc)proc.kill();if(server)server.close()});
