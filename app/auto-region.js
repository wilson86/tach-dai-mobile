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
  function minutes(value){
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value)))return null;
    return Number(value.slice(0,2))*60+Number(value.slice(3));
  }
  function valid(times){
    const values=['mn','mt','mb'].map(k=>minutes(times?.[k]));
    return values.every(v=>v!==null)&&values[0]<values[1]&&values[1]<values[2];
  }
  function target(settings,now){
    if(!settings.enabled||!settings.today||!valid(settings.times))return null;
    const time=clock(now);
    // Before the first daily cutover, retain the last (MB) region of the cycle.
    const region=time.minute>=minutes(settings.times.mb)?'mb':
      time.minute>=minutes(settings.times.mt)?'mt':time.minute>=minutes(settings.times.mn)?'mn':'mb';
    return {region,date:time.date,today:true};
  }
  function allIdle(states){
    return states.length===3&&states.every(s=>s?.schema===SCHEMA&&s.idle===true);
  }
  return {SCHEMA,clock,minutes,valid,target,allIdle};
});
