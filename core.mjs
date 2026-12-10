export const route={origin:'225 Baker St NW, Atlanta, GA',destination:'1345 Piedmont Ave NE, Atlanta, GA'};
export const min=n=>60000*n;
export const leaveAt=(arrival,early,seconds)=>arrival-min(early+Math.ceil(seconds/60));
export const alertType=(baseline,leave,now)=>leave<=now+min(2)?'leave':baseline-leave>=min(5)?'delay':'';
export function validPush(s){
  if(typeof s?.endpoint!=='string'||s.endpoint.length>1500)return false;
  try{
    const u=new URL(s.endpoint);
    return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname!=='/'&&
      /^(?:[a-z0-9-]+\.)*push\.apple\.com$|^fcm\.googleapis\.com$|^updates\.push\.services\.mozilla\.com$/.test(u.hostname)&&
      /^[A-Za-z0-9_-]{86,90}$/.test(s.keys?.p256dh||'')&&/^[A-Za-z0-9_-]{22,24}$/.test(s.keys?.auth||'');
  }catch{return false;}
}
export function validStart(x,now){
  return Number.isSafeInteger(x?.arrival)&&x.arrival>=now+min(10)&&x.arrival<=now+min(120)&&[0,5,10,15,20,25,30].includes(x.early)&&validPush(x.subscription);
}
