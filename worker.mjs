import webPush from 'web-push';
import {route,min,leaveAt,alertType,validStart,validPush} from './core.mjs';
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store, private'}});
const path=r=>new URL(r.url).pathname;
function matches(a,b){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
export default {async fetch(r,e){
  if(!path(r).startsWith('/api/'))return e.ASSETS.fetch(r);
  const secret=e.PILOT_CODE||'';
  if(secret.length<32||!matches(r.headers.get('Authorization')||'','Bearer '+secret))return json({error:'This is an invite-only test.'},401);
  if(r.method!=='GET'&&r.headers.get('Origin')!==new URL(r.url).origin)return json({error:'Same-origin requests only.'},403);
  if(!e.GOOGLE_ROUTES_KEY)return json({error:'Private pilot setup is incomplete.'},503);
  return e.WATCH.get(e.WATCH.idFromName('sample')).fetch(r);
}};
export class Watch {
  constructor(state,env){this.state=state;this.store=state.storage;this.env=env;}
  async duration(now){
    const day=new Date(now).toISOString().slice(0,10);
    await this.store.transaction(async tx=>{
      const q=await tx.get('quota')||{};
      const n=q.day===day?q.n:0;
      if(n>=36||now-(q.last||0)<min(1))throw Error('Pilot traffic check limit');
      await tx.put('quota',{day,n:n+1,last:now});
    });
    const res=await fetch('https://routes.googleapis.com/directions/v2:computeRoutes',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-Goog-Api-Key':this.env.GOOGLE_ROUTES_KEY,'X-Goog-FieldMask':'routes.duration'},signal:AbortSignal.timeout(9000),body:JSON.stringify({origin:{address:route.origin},destination:{address:route.destination},travelMode:'DRIVE',routingPreference:'TRAFFIC_AWARE',departureTime:new Date(now+15000).toISOString()})});
    if(!res.ok)throw Error('Routing unavailable');
    const s=(await res.json()).routes?.[0]?.duration;
    if(!/^\d+(?:\.\d+)?s$/.test(s||'')||Number(s.slice(0,-1))>7200)throw Error('No route');
    return Number(s.slice(0,-1));
  }
  async signingKeys(origin){
    return this.store.transaction(async tx=>{
      const saved=await tx.get('signing');
      if(saved)return saved;
      const v={...webPush.generateVAPIDKeys(),subject:origin};
      await tx.put('signing',v);return v;
    });
  }
  async notify(subscription,body){
    if(!validPush(subscription))return false;
    const vapidDetails=await this.store.get('signing');if(!vapidDetails)return false;
    const d=webPush.generateRequestDetails(subscription,JSON.stringify({body}),{TTL:240,urgency:'high',vapidDetails});
    return (await fetch(d.endpoint,{method:'POST',body:d.body,headers:d.headers,redirect:'error',signal:AbortSignal.timeout(9000)})).ok;
  }
  async fetch(r){
    const action=path(r),now=Date.now();
    if(r.method==='GET'&&action==='/api/config'){const key=await this.signingKeys(new URL(r.url).origin);return json({publicKey:key.publicKey,route});}
    if(r.method==='GET'&&action==='/api/state'){
      const x=await this.store.get('watch');
      return json({watch:x&&!x.starting?{arrival:x.arrival,leave:x.leave,checked:x.checked,error:!!x.error}:null});
    }
    if(r.method!=='POST')return json({error:'Unknown action.'},405);
    if(action==='/api/stop'){await this.store.delete('watch');await this.store.deleteAlarm();return json({ok:true});}
    if(action!=='/api/start')return json({error:'Unknown action.'},404);
    const text=await r.text();if(text.length>3400)return json({error:'Request too large.'},413);
    let data;try{data=JSON.parse(text);}catch{return json({error:'Invalid request.'},400);}
    if(!validStart(data,now))return json({error:'Choose a test arrival 10–120 minutes from now and enable notifications.'},400);
    const id=crypto.randomUUID();
    const reserved=await this.store.transaction(async tx=>{
      if(await tx.get('watch'))return false;
      await tx.put('watch',{id,starting:true,arrival:data.arrival});return true;
    });
    if(!reserved)return json({error:'Stop the existing test first.'},409);
    try{
      await this.store.setAlarm(Math.min(now+min(5),data.arrival));
      const leave=leaveAt(data.arrival,data.early,await this.duration(now));
      const watch={id,arrival:data.arrival,early:data.early,subscription:data.subscription,leave,baseline:leave,checked:now};
      const saved=await this.store.transaction(async tx=>{
        if((await tx.get('watch'))?.id!==id)return false;await tx.put('watch',watch);return true;
      });
      return saved?json({arrival:watch.arrival,leave}):json({error:'The test was stopped.'},409);
    }catch{
      await this.store.transaction(async tx=>{if((await tx.get('watch'))?.id===id)await tx.delete('watch');});
      return json({error:'No traffic estimate. Check the demo key and wait a minute before retrying.'},502);
    }
  }
  async alarm(){
    const w=await this.store.get('watch'),now=Date.now();
    if(!w)return;
    if(w.starting||now>=w.arrival){await this.store.delete('watch');return;}
    let send='';
    try{
      w.leave=leaveAt(w.arrival,w.early,await this.duration(now));w.checked=now;w.error=false;
      send=alertType(w.baseline,w.leave,now);
      if((await this.store.get('watch'))?.id!==w.id)return;
      if(send==='leave'&&!w.leaveSent)w.leaveSent=await this.notify(w.subscription,'Sample route: it’s time to leave.');
      if(send==='delay'&&!w.delaySent)w.delaySent=await this.notify(w.subscription,'Traffic changed the sample route. Plan to leave earlier.');
    }catch{w.error=true;}
    if((await this.store.get('watch'))?.id!==w.id)return;
    await this.store.put('watch',w);await this.store.setAlarm(Math.min(w.leaveSent?w.arrival:now+min(5),w.arrival));
  }
}
