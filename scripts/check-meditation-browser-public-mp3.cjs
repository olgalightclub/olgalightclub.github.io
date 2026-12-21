// Strict native protected-player fixture: synthetic auth, entitlement and tickets.
// Only the already-public excerpt is fetched, once, outside the browser.
// Its bytes are served from memory to fake /s tickets in the browser.
// No real protected content, customer credentials, provider calls or retained MP3.
const engines=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const SOURCE=process.env.SITE_SOURCE||path.resolve(__dirname,'..');
const browserName=process.env.BROWSER_ENGINE||'chromium';
if(!['chromium','webkit'].includes(browserName))throw Error('unsupported browser engine');
const OVERLAY=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp'};
const slug='proshchenie-i-prinyatie-roditeley',id='780d65b7-23c0-4a03-ac6e-0b6153000d2c';
const publicUrl='https://olga-med-audio.ol-de2.workers.dev/preview/'+slug;
let media;
function rangeReply(range){
 const size=media.length,headers={'content-type':'audio/mpeg','accept-ranges':'bytes','cache-control':'private, no-store'};
 if(!range)return {status:200,headers:{...headers,'content-length':String(size)},body:media};
 const m=range.match(/^bytes=(\d*)-(\d*)$/);let start=0,end=size-1;
 if(m&&(m[1]||m[2])){
   if(!m[1])start=Math.max(0,size-Number(m[2]));
   else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
   if(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start<size&&start<=end)
     return {status:206,headers:{...headers,'content-length':String(end-start+1),'content-range':`bytes ${start}-${end}/${size}`},body:media.subarray(start,end+1)};
 }
 return {status:416,headers:{...headers,'content-range':'bytes */'+size},body:''};
}
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;let rel=p.slice(1);if(p.endsWith('/'))rel+='index.html';
 if(!rel.startsWith('account/')||rel.includes('..')){res.writeHead(404).end();return;}
 const file=[path.join(OVERLAY,rel),path.join(SOURCE,rel)].find(x=>fs.existsSync(x)&&fs.statSync(x).isFile());
 if(!file){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));
});
(async()=>{
 const response=await fetch(publicUrl,{redirect:'error',signal:AbortSignal.timeout(30000)});
 assert.equal(response.status,200);assert.equal(response.headers.get('content-length'),'17749292');
 assert.ok(response.headers.get('content-type').startsWith('audio/mpeg'));
 media=Buffer.from(await response.arrayBuffer());assert.equal(media.length,17749292);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const opts={headless:true};if(browserName==='chromium'&&process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
 const browser=await engines[browserName].launch(opts);
 try{
  for(const ttl of [600,180]) for(const width of [390,1024]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});let ticket=0,asset=0,partial=0,errors=[],denyTicket=false,phase="setup";
   await context.addInitScript(({id,slug,ttl})=>{
    const originalNow=Date.now.bind(Date);let testClockOffset=0;Date.now=()=>originalNow()+testClockOffset;window.fixtureAdvanceTicketTime=()=>{testClockOffset+=(ttl+1)*1000;};
    let owner=sessionStorage.getItem('mock-owner')==='true', session=sessionStorage.getItem('mock-user')==='true'?{access_token:'synthetic-only',user:{id:'buyer',email:'test@example.test',user_metadata:{first_name:'Анна',last_name:'Тест'}}}:null;
    window.mockGrant=()=>{owner=true;sessionStorage.setItem('mock-owner','true');};
    const p={id,slug,title:'Прощение и принятие родителей',type:'meditation',sort:1,product_assets:[],description:'Тест интерфейса'};
    let authListener;
    window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session}}),onAuthStateChange:cb=>{authListener=cb},signOut:async()=>{sessionStorage.removeItem('mock-user');session=null;authListener?.('SIGNED_OUT',null);return {error:null}}},rpc:async()=>({error:null}),from(table){let filters={};let q={select(){return q},eq(k,v){filters[k]=v;return q},is(){return q},order(){return q},limit(){return q},single:async()=>({data:{name:'Анна Тест',role:'user'},error:null}),maybeSingle:async()=>({data:table==='products'?p:owner&&filters.user_id==='buyer'?{id:'owned'}:null,error:null}),then(resolve,reject){return Promise.resolve({data:table==='entitlements'&&owner&&filters.user_id==='buyer'?[{products:p}]:[],error:null}).then(resolve,reject)}};return q;}})};
   },{id,slug,ttl});
   await context.route('**/*',async r=>{
     const u=new URL(r.request().url());
     if(u.origin===base){if(u.pathname.includes('/vendor/supabase-'))return r.fulfill({status:200,contentType:'text/javascript',body:''});return r.continue();}
     if(u.hostname==='olga-med-audio.ol-de2.workers.dev'){
      if(u.pathname.startsWith('/ticket/')){assert.equal(r.request().headers().authorization,'Bearer synthetic-only');ticket++;if(denyTicket)return r.fulfill({status:403,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:'{}'});return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({url:'https://olga-med-audio.ol-de2.workers.dev/s/synthetic-'+ticket,expires_in:ttl})});}
      if(/^\/s\/synthetic-\d+$/.test(u.pathname)){
       const req=r.request();assert.ok(['GET','HEAD'].includes(req.method()));
       assert.equal(req.headers().authorization,undefined);assert.equal(req.headers().cookie,undefined);
       asset++;const reply=rangeReply(req.headers().range);if(reply.status===206)partial++;
       return r.fulfill(req.method()==='HEAD'?{...reply,body:''}:reply);
      }
     }
     return r.abort();
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   try{
   phase='login';
   await page.goto(base+'/account/?paid=1&paid_product='+slug);await page.getByText('Войдите с email, который указали при оплате, чтобы проверить покупку.').waitFor();assert.equal(await page.locator('audio').count(),0);assert.equal(ticket,0);
   await page.evaluate(()=>sessionStorage.setItem('mock-user','true'));await page.goto(base+'/account/?product='+slug);
   await page.getByText('Этого пока нет в вашем кабинете.').waitFor();assert.equal(await page.locator('audio').count(),0);assert.equal(ticket,0);
   await page.goto(base+'/account/?paid=1&paid_product='+slug);
   await page.getByText('Проверяем оплату. Практика появится').waitFor();assert.equal(await page.locator('#meditations a').count(),0);
   await page.evaluate(()=>window.mockGrant());await page.getByText('Доступ открыт. Практика уже в разделе').waitFor({timeout:8000});
   assert.equal(ticket,0);await page.locator('#meditations a[href*="'+slug+'"]').click();await page.locator('audio[src]').waitFor();assert.equal(ticket,1);
   // Verify resolved native play promises, actual advancing time, and
   // a fresh playing event for each ticket rather than clock movement alone.
   await page.evaluate(()=>{
     const a=document.querySelector('audio');window.fixturePlayed=[];window.fixtureAttempt=0;
     a.addEventListener('playing',()=>window.fixturePlayed.push(a.src.split('/').pop()));
     const b=document.createElement('button');b.id='fixture-play';b.textContent='Fixture play';
     b.addEventListener('click',()=>{
       const n=++window.fixtureAttempt;window.fixtureResult={n,status:'pending'};
       a.play().then(()=>{window.fixtureResult={n,status:'resolved'};},e=>{window.fixtureResult={n,status:'rejected',error:e.name};});
     });document.body.append(b);
   });
   async function nativePlay(n,from,ticketNo){
     await page.locator('#fixture-play').click();
     await page.waitForFunction(n=>window.fixtureResult?.n===n&&window.fixtureResult.status!=='pending',n,{timeout:30000});
     assert.deepEqual(await page.evaluate(()=>window.fixtureResult),{n,status:'resolved'});
     await advanced(from,ticketNo);
   }
   async function advanced(from,ticketNo){
     await page.waitForFunction(({from,ticketNo})=>{
       const a=document.querySelector('audio');return a&&!a.paused&&!a.seeking&&a.readyState>=3&&a.currentTime>from+.3&&a.src.endsWith('/s/synthetic-'+ticketNo)&&window.fixturePlayed.includes('synthetic-'+ticketNo);
     },{from,ticketNo},{timeout:30000});
     assert.equal(await page.locator('audio').evaluate(a=>a.error?.code||0),0);
   }
   phase='initial-play';await nativePlay(1,0,1);assert(asset>0);
   assert.ok(Math.abs(await page.locator('audio').evaluate(a=>a.duration)-554.640)<1);
   // While playing, advance only the test clock beyond expiry then seek:
   // the app must renew and automatically resume the new source at 300s.
   phase='playing-renewal-300';await page.evaluate(()=>{window.fixtureAdvanceTicketTime();document.querySelector('audio').currentTime=300;});
   await page.waitForFunction(()=>document.querySelector('audio')?.src.endsWith('/s/synthetic-2'),null,{timeout:10000});assert.equal(ticket,2);
   await advanced(300,2);
   // Pause, expire and seek again. New source must not autoplay, then
   // explicit user activation must resume at the requested 548 second mark.
   await page.locator('audio').evaluate(a=>a.pause());
   phase='paused-renewal-548';await page.evaluate(()=>{window.fixtureAdvanceTicketTime();document.querySelector('audio').currentTime=548;});
   await page.waitForFunction(()=>document.querySelector('audio')?.src.endsWith('/s/synthetic-3'),null,{timeout:10000});assert.equal(ticket,3);
   assert.equal(await page.locator('audio').evaluate(a=>a.paused),true);
   await nativePlay(2,548,3);
   await page.locator('audio').evaluate(a=>a.pause());
   // Mock refund on the next renewal. Fail closed, remove old source.
   phase='revoked';denyTicket=true;await page.evaluate(()=>{window.fixtureAdvanceTicketTime();document.querySelector('audio').currentTime=1;});
   await page.getByText('Не удалось подтвердить доступ.').waitFor();assert.equal(await page.locator('audio[src]').count(),0);assert.equal(ticket,4);
   await page.locator('#fixture-play').evaluate(b=>b.remove());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.getByRole('button',{name:'Выйти'}).click();await page.getByRole('heading',{name:'Вход в личный кабинет'}).waitFor();assert.equal(await page.locator('audio').count(),0);assert.equal(ticket,4);assert.deepEqual(errors,[]);assert.ok(partial>0,'native Range response expected');
   console.log('PASS '+browserName+' '+width+'px TTL '+ttl+'s: real public MP3 in synthetic protected cabinet, initial native play, playing renewal at 300s, paused renewal at 548s, resolved play promises, refusal and logout; no real paid media or credentials');}catch(error){
     const state=await page.evaluate(()=>{const a=document.querySelector('audio');return a?{paused:a.paused,ready:a.readyState,network:a.networkState,seeking:a.seeking,time:a.currentTime,duration:Number.isFinite(a.duration)?a.duration:null,error:a.error?.code||0,result:window.fixtureResult,played:window.fixturePlayed}:null;}).catch(()=>null);
     console.error(JSON.stringify({browserName,width,ttl,phase,ticket,asset,partial,state,errors}));throw error;
   }finally{await context.close();}
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

