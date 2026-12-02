'use strict';
// Actual installed Chromium, isolated localhost profile, synthetic wagers only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),ngang=process.env.NGANG_ROOT||path.resolve(root,'../kts-ngang-1022-reference');
const chrome=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const A=require('../app/auto-region.js'),assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const reports=[];let proc,ws,server;
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'kts-auto-region-'));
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
 const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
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
 await check('initial off, manual unlocked, no time configuration UI',`!$('autoRegion').checked&&!$('sharedRegion').disabled&&!document.querySelector('input[type=time]')&&!$('autoRegionTimes')`);
 await evaluate(`$('autoRegion').checked=true;saveAutoSettings();checkAutoRegion()`);
 const synchronized=`['tachFrame','ngangFrame'].every(id=>{const d=$(id).contentDocument;return d.getElementById('region').value===$('sharedRegion').value&&d.getElementById('date').value===$('sharedDate').value})&&$('dvRegion').value===$('sharedRegion').value&&$('dvDate').value===$('sharedDate').value`;
 await check('three real tabs synchronized at first boundary',`$('sharedRegion').value==='mn'&&${synchronized}`);
 await evaluate(`window.__qaClock=Date.parse('2026-12-02T09:30:00Z');new Promise(r=>setTimeout(r,1200))`);
 await check('installed timer applies a boundary without manual check call',`$('sharedRegion').value==='mt'&&${synchronized}`);
 for(const [stamp,region,date] of [['2026-12-02T09:29:59Z','mn','2026-12-02'],['2026-12-02T09:30:00Z','mt','2026-12-02'],['2026-12-02T10:29:59Z','mt','2026-12-02'],['2026-12-02T10:30:00Z','mb','2026-12-02'],['2026-12-02T16:59:59Z','mb','2026-12-02'],['2026-12-02T17:00:00Z','mn','2026-12-03']]){
  await evaluate(`window.__qaClock=Date.parse('${stamp}');checkAutoRegion()`);
  await check('boundary '+stamp,`$('sharedRegion').value==='${region}'&&$('sharedDate').value==='${date}'&&${synchronized}`);
 }
 await check('checked hard-locks all three region selectors',`$('sharedRegion').disabled&&$('dvRegion').disabled&&['tachFrame','ngangFrame'].every(id=>$(id).contentDocument.getElementById('region').disabled)`);
 await evaluate(`$('sharedRegion').value='mb';$('sharedRegion').dispatchEvent(new Event('change'))`);
 await check('locked region change event cannot override auto or turn checkbox off',`$('autoRegion').checked&&$('sharedRegion').value==='mn'`);
 await evaluate(`$('autoRegion').checked=false;$('autoRegion').dispatchEvent(new Event('change'));$('sharedRegion').value='mn';$('sharedRegion').dispatchEvent(new Event('change'));`);
 await check('unchecked unlocks manual selectors and persists',`!$('autoRegion').checked&&!$('sharedRegion').disabled&&!$('dvRegion').disabled&&['tachFrame','ngangFrame'].every(id=>!$(id).contentDocument.getElementById('region').disabled)&&!JSON.parse(localStorage.getItem(SHARED_SETTINGS_KEY)).auto.enabled&&$('sharedRegion').value==='mn'`);
 await call('Page.reload');await wait(ready);
 await check('unchecked state survives reload with all region selectors unlocked',`!$('autoRegion').checked&&!$('sharedRegion').disabled&&!$('dvRegion').disabled&&['tachFrame','ngangFrame'].every(id=>!$(id).contentDocument.getElementById('region').disabled)`);
 await evaluate(`$('autoRegion').checked=true;$('sharedDate').value='2026-10-04';$('sharedDate').dispatchEvent(new Event('change'));checkAutoRegion()`);
 await check('historical date never advances',`$('sharedDate').value==='2026-10-04'&&$('dvDate').value==='2026-10-04'&&$('sharedRegion').value==='mn'`);
 await evaluate(`$('sharedToday').checked=true;syncSharedSettings();saveAutoSettings()`);
 // Every mode's input and results guard even programmatic, non-notifying state.
 for(const mode of ['tachFrame','ngangFrame','davong'])for(const kind of ['input','output']){
  await evaluate(`window.__qaClock=Date.parse('2026-12-02T01:00:00Z');checkAutoRegion();`);
  const el=mode==='davong'?`$('dv${kind==='input'?'Input':'Output'}')`:`$('${mode}').contentDocument.getElementById('${kind}')`;
  await evaluate(`${el}.value='2d 12 34 dx 1n';window.__qaClock=Date.parse('2026-12-02T09:30:00Z');checkAutoRegion()`);
  await check(mode+' '+kind+' preserved while due',`$('sharedRegion').value==='mn'&&${el}.value==='2d 12 34 dx 1n'`);
  await evaluate(`${el}.value=''`);
 }
 for(const key of ['tachDaiMobileExactOutputLedgerV1','tachDaiNgangExactOutputLedgerV1','KTS_DAVONG_WORKING_ROWS_V1']){
  await evaluate(`window.__qaClock=Date.parse('2026-12-02T01:00:00Z');checkAutoRegion();localStorage.setItem('${key}','invalid-private-ledger');window.__qaClock=Date.parse('2026-12-02T09:30:00Z');checkAutoRegion()`);
  await check('uncertain persisted ledger '+key,`$('sharedRegion').value==='mn'&&localStorage.getItem('${key}')==='invalid-private-ledger'`);
  await evaluate(`localStorage.removeItem('${key}')`);
 }
 await evaluate(`window.__qaClock=Date.parse('2026-12-02T01:00:00Z');checkAutoRegion();window.__savedProbe=$('ngangFrame').contentWindow.getUnifiedAutoRegionState;$('ngangFrame').contentWindow.getUnifiedAutoRegionState=undefined;window.__qaClock=Date.parse('2026-12-02T09:30:00Z');checkAutoRegion()`);
 await check('old or unavailable Ngang holds all settings',`$('sharedRegion').value==='mn'`);
 await evaluate(`$('ngangFrame').contentWindow.getUnifiedAutoRegionState=window.__savedProbe;window.dispatchEvent(new Event('focus'))`);
 await check('foreground catches missed boundary',`$('sharedRegion').value==='mt'&&${synchronized}`);
 // Pending clipboard must hold even when DOM values are empty.
 for(const id of ['tachFrame','ngangFrame']){
  await evaluate(`window.__qaClock=Date.parse('2026-12-02T01:00:00Z');checkAutoRegion();window.__pendingFrame=$('${id}').contentWindow;Object.defineProperty(__pendingFrame.navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(r=>window.__finishClipboard=r)}});__pendingFrame.writeClipboardText('synthetic probe');window.__qaClock=Date.parse('2026-12-02T09:30:00Z');checkAutoRegion()`);
  await check(id+' in-flight clipboard defers transition',`$('sharedRegion').value==='mn'&&!__pendingFrame.getUnifiedAutoRegionState().idle`);
  await evaluate(`__finishClipboard();new Promise(r=>setTimeout(r,0))`);
 }
 await evaluate(`checkAutoRegion();window.__oldUpdate=$('ngangFrame').contentWindow.updateUI;$('ngangFrame').contentWindow.updateUI=()=>{throw Error('SYNTHETIC_UPDATE_FAILURE')};window.__qaClock=Date.parse('2026-12-02T17:00:00Z');checkAutoRegion()`);
 await check('failed update rolls all settings back across midnight and disables auto',`!$('autoRegion').checked&&$('sharedRegion').value==='mt'&&$('sharedDate').value==='2026-12-02'&&${synchronized}`);
 await evaluate(`$('ngangFrame').contentWindow.updateUI=__oldUpdate;window.__qaClock=Date.parse('2026-12-02T09:30:00Z');$('autoRegion').checked=true;saveAutoSettings();checkAutoRegion()`);
 // Real parser + source/Cut state, read-only probes must not invalidate it.
 await evaluate(`const w=$('tachFrame').contentWindow;w.document.getElementById('input').value='2d 12 34 dx 4n';w.run();window.__before={input:w.document.getElementById('input').value,output:w.document.getElementById('output').value};window.__qaClock=Date.parse('2026-12-02T10:30:00Z');checkAutoRegion()`);
 await check('real parser results and active ledger remain byte-exact',`(()=>{const d=$('tachFrame').contentDocument;return !!__before.output&&d.getElementById('input').value===__before.input&&d.getElementById('output').value===__before.output&&$('sharedRegion').value==='mt'})()`);
 // Explicit clear leaves Undo history: still not an idle scope transition.
 await evaluate(`$('tachFrame').contentDocument.getElementById('clearBtn').click();checkAutoRegion()`);
 await check('Undo history still defers auto after explicit clear',`$('sharedRegion').value==='mt'&&!$('tachFrame').contentWindow.getUnifiedAutoRegionState().idle`);
 // Reload in isolated profile also checks persisted opt-in and hour choices.
 await call('Page.reload');await wait(ready);
 await check('checkbox and hard lock persist after reload',`$('autoRegion').checked&&$('sharedRegion').disabled&&!document.querySelector('input[type=time]')`);
 // Warm all installed service workers and their exact scope caches.
 await wait(`navigator.serviceWorker.getRegistrations().then(rs=>rs.length===3&&rs.every(r=>!!r.active))`);
 await evaluate(`prepareOfflineEngine()`);
 await check('all three cache namespaces coexist after workers activate',`caches.keys().then(keys=>['tach-dai-mobile-','tach-dai-ngang-','kts-tach-unified-'].every(prefix=>keys.some(k=>k.startsWith(prefix))))`);
 await call('Page.reload');await wait(ready);
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await call('Page.reload');await wait(ready);
 await check('actual offline reload includes both iframe engines and auto script',`!!window.KTS_AUTO_REGION&&['tachFrame','ngangFrame'].every(id=>$(id).contentWindow.KTS_BUSINESS_ENGINE.ENGINE_SHA256===EXPECTED_ENGINE)`);
 await evaluate(`window.__qaClock=Date.parse('2026-12-02T17:00:00Z');window.dispatchEvent(new Event('pageshow'));checkAutoRegion()`);
 await check('offline GMT+7 midnight with host timezone Los Angeles',`$('sharedDate').value==='2026-12-03'&&${synchronized}`);
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await check('mobile width exposes checkbox without time configuration',`$('autoRegion').getBoundingClientRect().width>0&&$('sharedRegion').getBoundingClientRect().right<=innerWidth&&!document.querySelector('input[type=time]')`);
 await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await evaluate(`window.__qaClock=Date.parse('2026-12-02T01:00:00Z');checkAutoRegion();$('dvInput').value='3d 00 11 22 dx 4n';$('dvRun').click()`);
 await evaluate(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}});$('dvTapResultList').querySelector('.dv-checkbox-row input').click();$('dvCutSelection').click();new Promise(r=>setTimeout(r,30))`);
 const savedDv=await evaluate(`localStorage.getItem('KTS_DAVONG_WORKING_ROWS_V1')`);
 await evaluate(`window.__savedDv=localStorage.getItem('KTS_DAVONG_WORKING_ROWS_V1')`);
 await check('Da Vong real ledger created for reload proof',`!!__savedDv&&!!$('dvOutput').value`);
 await call('Page.reload');await wait(ready);
 await evaluate(`window.__qaClock=Date.parse('2026-12-02T17:00:00Z');checkAutoRegion()`);
 await check('auto launch and midnight preserve restored Da Vong ledger and original scope',`$('dvDate').value==='2026-12-02'&&$('dvRegion').value==='mn'&&!!$('dvOutput').value&&localStorage.getItem('KTS_DAVONG_WORKING_ROWS_V1')===${JSON.stringify(savedDv)}&&!checkAutoRegion()`);
 await check('busy restored session still shows shared schedule and hides duplicate child settings',`!$('sharedSchedule').textContent.includes('Đang nạp')&&$('tachFrame').contentDocument.getElementById('region').parentElement.style.display==='none'`);
 const screenshot=process.env.QA_SCREENSHOT;
 if(screenshot){await evaluate('scrollTo(0,0)');const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(screenshot,Buffer.from(shot.data,'base64'))}
 console.log(JSON.stringify({pass:reports.length,fail:0,hostTimezone:'America/Los_Angeles',profile,report:reports}));
 await call('Browser.close').catch(()=>{});
}
main().catch(e=>{console.error(e.stack);console.error(JSON.stringify({pass:reports.length,fail:1,profile,report:reports}));process.exitCode=1}).finally(()=>{if(ws)ws.close();if(proc)proc.kill();if(server)server.close()});
