// Chromium/WebKit integration, synthetic auth, entitlement and silent media fixture.
// All external network is intercepted; no live credentials, real audio or transactions.
const engines=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const SOURCE=process.env.SITE_SOURCE||path.resolve(__dirname,'..');
const browserName=process.env.BROWSER_ENGINE||'chromium';
if(!['chromium','webkit'].includes(browserName))throw Error('unsupported browser engine');
const OVERLAY=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp'};
const slug='proshchenie-i-prinyatie-roditeley',id='780d65b7-23c0-4a03-ac6e-0b6153000d2c';
const wav=Buffer.alloc(44+16000*5);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;let rel=p.slice(1);if(p.endsWith('/'))rel+='index.html';
 if(!rel.startsWith('account/')||rel.includes('..')){res.writeHead(404).end();return;}
 const file=[path.join(OVERLAY,rel),path.join(SOURCE,rel)].find(x=>fs.existsSync(x)&&fs.statSync(x).isFile());
 if(!file){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const opts={headless:true};if(browserName==='chromium'&&process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
 const browser=await engines[browserName].launch(opts);
 try{
  for(const ttl of [600,180]) for(const width of [390,1024]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});let ticket=0,asset=0,errors=[],denyTicket=false;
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
      if(/^\/s\/synthetic-\d+$/.test(u.pathname)){asset++;const range=r.request().headers().range;const m=range?.match(/^bytes=(\d+)-(\d*)$/);if(m){const start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),wav.length-1):wav.length-1;return r.fulfill({status:206,headers:{'content-type':'audio/wav','accept-ranges':'bytes','content-range':`bytes ${start}-${end}/${wav.length}`,'cache-control':'private, no-store'},body:wav.subarray(start,end+1)});}return r.fulfill({status:200,headers:{'content-type':'audio/wav','accept-ranges':'bytes'},body:wav});}
     }
     return r.abort();
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/account/?paid=1&paid_product='+slug);await page.getByText('Войдите с email, который указали при оплате, чтобы проверить покупку.').waitFor();assert.equal(await page.locator('audio').count(),0);assert.equal(ticket,0);
   await page.evaluate(()=>sessionStorage.setItem('mock-user','true'));await page.goto(base+'/account/?product='+slug);
   await page.getByText('Этого пока нет в вашем кабинете.').waitFor();assert.equal(await page.locator('audio').count(),0);assert.equal(ticket,0);
   await page.goto(base+'/account/?paid=1&paid_product='+slug);
   await page.getByText('Проверяем оплату. Практика появится').waitFor();assert.equal(await page.locator('#meditations a').count(),0);
   await page.evaluate(()=>window.mockGrant());await page.getByText('Доступ открыт. Практика уже в разделе').waitFor({timeout:8000});
   assert.equal(ticket,0);await page.locator('#meditations a[href*="'+slug+'"]').click();await page.locator('audio[src]').waitFor();assert.equal(ticket,1);
   // A real user-activation click drives the native audio API. The added test button is fixture-only.
   await page.evaluate(()=>{const b=document.createElement('button');b.id='fixture-play';b.textContent='Fixture play';b.addEventListener('click',()=>document.querySelector('audio').play().catch(e=>{window.fixturePlayError=e.name;}));document.body.append(b);});
   await page.locator('#fixture-play').click();await page.waitForFunction(()=>document.querySelector('audio')?.currentTime>0.1||window.fixturePlayError);assert.equal(await page.evaluate(()=>window.fixturePlayError||null),null);assert(asset>0);
   await page.locator('audio').evaluate(a=>{a.pause();a.currentTime=2;});await page.waitForFunction(()=>Math.abs(document.querySelector('audio')?.currentTime-2)<.05);
   // Simulate expiry of the current ticket while paused, using only the fixture clock.
   await page.evaluate(()=>{window.fixtureAdvanceTicketTime();document.querySelector('audio').currentTime=3.1;});
   await page.waitForFunction(()=>document.querySelector('audio')?.src.endsWith('/s/synthetic-2'));assert.equal(ticket,2);
   await page.locator('#fixture-play').click();await page.waitForFunction(()=>document.querySelector('audio')?.currentTime>=3.05||window.fixturePlayError);assert.equal(await page.evaluate(()=>window.fixturePlayError||null),null);
   await page.locator('audio').evaluate(a=>a.pause());
   // A new ticket is denied after the simulated refund; play/seek must not expose old src.
   denyTicket=true;await page.evaluate(()=>{window.fixtureAdvanceTicketTime();document.querySelector('audio').currentTime=1;});
   await page.getByText('Не удалось подтвердить доступ.').waitFor();assert.equal(await page.locator('audio[src]').count(),0);assert.equal(ticket,3);
   await page.locator('#fixture-play').evaluate(b=>b.remove());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.getByRole('button',{name:'Выйти'}).click();await page.getByRole('heading',{name:'Вход в личный кабинет'}).waitFor();assert.equal(await page.locator('audio').count(),0);assert.equal(ticket,3);assert.deepEqual(errors,[]);
   console.log('PASS '+browserName+' '+width+'px TTL '+ttl+'s: login guidance, no unpaid access, pending, entitlement refresh, native audio play/seek/renewal/refusal with synthetic media, logout, no overflow or console errors');await context.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
