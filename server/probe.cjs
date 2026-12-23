const assert = require('node:assert/strict');
const { server } = require('./src/index');
const { WebSocket } = require('ws');
async function main() {
  let port=8080;
  await new Promise((resolve,reject)=>{
    server.once('error',e=>{if(e.code==='EADDRINUSE'){port=0;server.listen(0,'127.0.0.1',resolve);}else reject(e);});
    server.listen(port,'127.0.0.1',resolve);
  });
  port=server.address().port;
  const base='http://127.0.0.1:'+port+'/api/v1';
  let token, count=0;
  async function call(method,path,body,status=200,key) {
    const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',
      ...(token?{Authorization:'Bearer '+token}:{}),...(key?{'Idempotency-Key':key}:{})},
      ...(body===undefined?{}:{body:JSON.stringify(body)})});
    const json=await r.json();
    assert.equal(r.status,status,method+' '+path+' '+JSON.stringify(json));
    assert.ok(status>=400?json.error:json.data!==undefined,'Invalid envelope '+path);
    count++; return json.data;
  }
  let ws;
  try {
    await call('GET','/health');
    await call('GET','/auth/demo-users');
    await call('GET','/auth/me',undefined,401);
    const admin=await call('POST','/auth/session',{userId:'u-aarav'}); token=admin.token;
    await call('GET','/auth/me');
    await call('GET','/admin/analytics?range=30d');
    const customer=await call('POST','/auth/session',{userId:'u-ananya'}); token=customer.token;
    await call('GET','/admin/analytics?range=30d',undefined,403);
    await call('POST','/auth/logout');
    await call('GET','/auth/me',undefined,401);
    token=admin.token;
    for(const p of ['/users/me','/users/me/friends','/users/me/presence','/users/me/preferences','/users/me/saved',
      '/discovery/locations','/discovery/home?locationId=koramangala','/discovery/experiences?platform=scenes&q=music',
      '/discovery/experiences/exp-indie-music','/plans','/payments/methods','/bookings','/bookings/GTH-7314']) await call('GET',p);
    await call('GET','/discovery/experiences/missing',undefined,404);
    ws=new WebSocket('ws://127.0.0.1:'+port+'/ws');
    const events=[];
    ws.on('message',raw=>events.push(JSON.parse(raw)));
    await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j);});
    for(const channel of ['presence:indiranagar','plan:saturday-night-out']) ws.send(JSON.stringify({action:'subscribe',channel}));
    await new Promise(r=>setTimeout(r,80));
    await call('PATCH','/users/me/presence',{status:'available',availableTonight:true,neighborhood:'Indiranagar'});
    await call('PATCH','/users/me/preferences',{allowNudges:false});
    await call('POST','/users/me/saved',{experienceId:'exp-indie-music'});
    await call('DELETE','/users/me/saved/exp-indie-music');
    const exp=await call('GET','/discovery/experiences/exp-indie-music');
    const draft={title:'Probe plan',date:'2026-12-25',time:'19:30',budgetMin:300,budgetMax:700,selectedExperience:exp,invitedFriendIds:['u-ananya']};
    const p=await call('POST','/plans',draft,201,'plan-key');
    assert.equal((await call('POST','/plans',draft,201,'plan-key')).id,p.id);
    const path='/plans/saturday-night-out';
    await call('GET',path);
    await call('POST',path+'/votes',{optionId:'opt-toit'});
    await call('PATCH',path+'/rsvp',{status:'maybe'});
    await call('POST',path+'/invites',{friendIds:['u-sneha']});
    await call('GET',path+'/messages');
    const m=await call('POST',path+'/messages',{text:'Probe'},200,'msg-key');
    assert.equal((await call('POST',path+'/messages',{text:'Probe'},200,'msg-key')).message.id,m.message.id);
    await call('GET',path+'/momentum');
    await call('POST',path+'/nudge',{});
    await call('POST',path+'/lock',{winnerOptionId:'opt-toit'});
    await call('POST','/payments/quote',{baseAmount:499,groupSize:4});
    const intent={planId:'saturday-night-out',methodId:'upi-demo',amount:449};
    const i=await call('POST','/payments/intent',intent,200,'pay-key');
    assert.equal((await call('POST','/payments/intent',intent,200,'pay-key')).transactionId,i.transactionId);
    const b={planId:'saturday-night-out',experienceId:exp.id,amountPaid:449,members:[],platform:'Scenes'};
    const booking=await call('POST','/bookings',b,201,'booking-key');
    assert.equal((await call('POST','/bookings',b,201,'booking-key')).reference,booking.reference);
    await call('GET','/bookings/'+booking.reference);
    await call('PATCH','/bookings/'+booking.reference+'/addon',{dinnerAddonAdded:true});
    await new Promise(r=>setTimeout(r,100));
    for(const event of ['presence.changed','vote.updated','rsvp.updated','chat.message','plan.updated','booking.confirmed'])
      assert.ok(events.some(e=>e.event===event),'Missing '+event);
    await call('POST','/demo/reset');
    assert.equal((await call('GET','/bookings')).length,1);
    console.log('PASS '+count+' HTTP checks and 6 WebSocket events on port '+port);
  } finally { ws?.terminate(); server.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
