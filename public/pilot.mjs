const $=k=>document.getElementById(k);
let code='',config;
const status=x=>$('status').textContent=x;
const clock=n=>new Date(n).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
async function call(path,data){
  const r=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
  const x=await r.json();if(!r.ok)throw Error(x.error||'Pilot unavailable.');return x;
}
$('unlock').onclick=async()=>{try{code=$('code').value;config=await call('config');$('code').value='';$('controls').hidden=false;$('route').textContent=config.route.origin+' to '+config.route.destination;status('Choose a time 10–120 minutes from now.');}catch(e){status(e.message);}};
$('start').onclick=async()=>{try{
  const arrival=+new Date($('arrival').value);
  if(!Number.isFinite(arrival))throw Error('Choose a sample arrival time first.');
  if(!('PushManager' in window)||!('Notification'in window)||!('serviceWorker'in navigator))throw Error('On iPhone, add this pilot to Home Screen and open it from that icon.');
  if(await Notification.requestPermission()!=='granted')throw Error('Notifications weren’t allowed.');
  await navigator.serviceWorker.register('/sw.js');const reg=await navigator.serviceWorker.ready;
  const k=config.publicKey.replace(/-/g,'+').replace(/_/g,'/');
  const applicationServerKey=Uint8Array.from(atob(k.padEnd(Math.ceil(k.length/4)*4,'=')),x=>x.charCodeAt(0));
  const subscription=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
  const x=await call('start',{arrival,early:Number($('early').value),subscription:subscription.toJSON()});status('Test active. Estimated leave time: '+clock(x.leave)+'.');
}catch(e){status(e.message);}};
$('state').onclick=async()=>{try{const {watch:w}=await call('state');status(w?'Estimated leave time: '+clock(w.leave)+(w.error?' (last traffic check failed).':'.'):'No active test.');}catch(e){status(e.message);}};
$('stop').onclick=async()=>{try{await call('stop',{});status('Test stopped and deleted.');}catch(e){status(e.message);}};
