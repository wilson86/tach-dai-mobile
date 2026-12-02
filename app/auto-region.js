(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.KTS_AUTO_REGION=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SCHEMA='KTS_AUTO_REGION_IDLE_V1';
  // Vietnam has a fixed UTC+7 offset. No network or host timezone/Intl dependency.
  function clock(now=Date.now()){
    const d=new Date(Number(now)+7*3600000);
    if(!Number.isFinite(d.getTime()))throw Error('INVALID_CLOCK');
    return {date:d.toISOString().slice(0,10),minute:d.getUTCHours()*60+d.getUTCMinutes()};
  }
  function target(settings,now){
    if(!settings.enabled||!settings.today)return null;
    const time=clock(now);
    // Owner-approved fixed policy. Legacy saved configurable hours are ignored.
    const region=time.minute>=17*60+30?'mb':time.minute>=16*60+30?'mt':'mn';
    return {region,date:time.date,today:true};
  }
  function allIdle(states){
    return states.length===3&&states.every(s=>s?.schema===SCHEMA&&s.idle===true);
  }
  return {SCHEMA,clock,target,allIdle};
});
