const {spawn} = require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {WebSocket}=require('../server/node_modules/ws');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitUrl(url) {
  for(let i=0;i<100;i++){try {const r=await fetch(url);if(r.ok)return r;}catch{} await sleep(100);}
  throw Error('Unavailable '+url);
}
async function main(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gather-browser-'));
  const vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5179','--strictPort'],{windowsHide:true,stdio:'ignore'});
  const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--remote-debugging-port=9229','--user-data-dir='+dir,'about:blank'
  ],{windowsHide:true,stdio:'ignore'});
  let ws;
  try{
    await waitUrl('http://127.0.0.1:5179/');
    await waitUrl('http://127.0.0.1:9229/json/version');
    const pages=await (await fetch('http://127.0.0.1:9229/json/list')).json();
    ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
    await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j);});
    let seq=0; const pending=new Map(), errors=[];
    ws.on('message',raw=>{
      const m=JSON.parse(raw);
      if(m.id && pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}
      if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));
      if(m.method==='Log.entryAdded' && m.params.entry.level==='error') errors.push(m.params.entry.text);
    });
    const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
    await send('Runtime.enable');await send('Log.enable');await send('Page.enable');
    const session=await (await fetch('http://localhost:8080/api/v1/auth/session',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:'u-aarav'})
    })).json();
    await send('Page.addScriptToEvaluateOnNewDocument',{source:
      'sessionStorage.setItem("gather.auth.token.v1",'+JSON.stringify(session.data.token)+');'+
      'sessionStorage.setItem("gather.auth.user.v1",'+JSON.stringify(JSON.stringify(session.data.user))+');'});
    const routes=['/','/login','/home','/explore','/plans/new','/plans/saturday-night-out','/checkout/saturday-night-out','/bookings/GTH-7314','/profile','/admin/analytics'];
    for(const route of routes){
      const r=await fetch('http://127.0.0.1:5179'+route);
      if(r.status!==200) throw Error(route+' '+r.status);
      await send('Page.navigate',{url:'http://127.0.0.1:5179'+route});
      let result;
      for(let attempt=0;attempt<50;attempt++){
        await sleep(100);
        result=await send('Runtime.evaluate',{expression:'document.querySelector("#root")?.children.length',returnByValue:true});
        if(result.result.value) break;
      }
      if(!result.result.value) throw Error('Empty root '+route);
    }
    for(const file of fs.readdirSync('public/assets').filter(f=>f.endsWith('.jpg'))){
      const r=await fetch('http://127.0.0.1:5179/assets/'+file);
      if(r.status!==200 || !r.headers.get('content-type')?.includes('image')) throw Error('Asset '+file);
    }
    if(errors.length) throw Error(errors.join('\n'));
    console.log('PASS 10 SPA routes, JPG assets, zero browser runtime errors');
  }finally{
    ws?.close();vite.kill();chrome.kill();
    await sleep(400);
    try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
