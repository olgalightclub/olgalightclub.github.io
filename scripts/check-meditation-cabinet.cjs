// Synthetic cabinet integration. No real session, payment, or paid audio is requested.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require(process.env.JSDOM_MODULE || 'jsdom');
const helper = fs.readFileSync(__dirname + '/../account/meditation-audio.js', 'utf8').replace(/^export /gm, '');
const paymentHelper = fs.readFileSync(__dirname + '/../account/payment-status.js', 'utf8').replace(/^export /gm, '');
const source = fs.readFileSync(__dirname + '/../account/account.js', 'utf8').replace(/^import .*;$/gm, '');
const slug = 'proshchenie-i-prinyatie-roditeley';
const practice = { id:'780d65b7-23c0-4a03-ac6e-0b6153000d2c', slug, title:'Прощение и принятие родителей', type:'meditation', sort:1, cover_url:'/approved.webp', product_assets:[] };
const sessionFor = id => ({ access_token:'synthetic-' + id, user:{id,email:id+'@example.test',user_metadata:{first_name:'Анна',last_name:'Светлова'}} });
const tick = () => new Promise(r => setTimeout(r, 15));
async function boot({query='', owner=true, holdProduct=false, denyTicket=false, fastWatch=false}={}) {
  const dom = new JSDOM('<main id="app"></main><a id="contact"></a><button id="logout" hidden></button>', {url:'https://example.test/account/'+query,runScripts:'outside-only'});
  const w=dom.window, d=w.document, requests=[], filters=[];
  if(fastWatch){
    const original=w.setTimeout.bind(w);
    w.setTimeout=(fn, delay, ...args)=>original(fn,delay===3000?12:delay,...args);
  }
  w.HTMLMediaElement.prototype.load=function(){};
  w.HTMLMediaElement.prototype.pause=function(){};
  let session=sessionFor('buyer'), listener, unblock;
  let delayed = holdProduct ? new Promise(resolve=>{unblock=resolve;}) : null;
  const p={name:'Анна Светлова',role:'admin'};
  const sb={
    auth:{getSession:async()=>({data:{session}}),onAuthStateChange:cb=>{listener=cb;}},
    rpc:async()=>({error:null}),
    from(table){
      const eqs={};
      const q={select(){return q;},eq(k,v){eqs[k]=v;filters.push([table,k,v]);return q;},is(){return q;},limit(){return q;},order(){return q;},
        single:async()=>({data:p}),
        maybeSingle:async()=>{
          if(table==='products'){if(delayed)await delayed;return {data:practice};}
          return {data:owner && eqs.user_id==='buyer'?{id:'synthetic-entitlement'}:null};
        },
        then(resolve,reject){
          // Simulate broad admin read permission unless explicit account filter is present.
          const rows=table==='entitlements' && (!eqs.user_id || (owner && eqs.user_id==='buyer'))?[{products:practice}]:[];
          return Promise.resolve({data:rows,error:null}).then(resolve,reject);
        }};
      return q;
    }
  };
  w.CONFIG={supabaseUrl:'https://example.test',supabaseAnonKey:'synthetic',telegramEnabled:false,contactEmail:'test@example.test'};
  w.supabase={createClient:()=>sb};
  w.fetch=async(url,opts)=>{requests.push({url,auth:opts.headers.Authorization});return denyTicket?{ok:false,status:403}:{ok:true,json:async()=>({url:'https://olga-med-audio.ol-de2.workers.dev/s/synthetic',expires_in:600})};};
  w.eval(helper+'\n'+paymentHelper+'\n'+source);await tick();
  return {dom,d,requests,filters,unblock,grant(){owner=true;},async signOut(){session=null;listener('SIGNED_OUT',null);await tick();}};
}
(async()=>{
  const mine=await boot();assert(mine.d.querySelector('#meditations a[href*="'+slug+'"]'));
  assert(mine.filters.some(x=>x.join(':')==='entitlements:user_id:buyer'));
  const other=await boot({owner:false});assert(!other.d.querySelector('#meditations a[href*="'+slug+'"]'));
  const waiting=await boot({query:'?paid=1&paid_product='+slug,owner:false});
  assert(waiting.d.body.textContent.includes('Проверяем оплату.'));
  assert(!waiting.d.body.textContent.includes('Доступ открыт.'));
  assert(waiting.d.body.textContent.includes('Обновить статус'));
  assert(!waiting.d.querySelector('audio')); assert.equal(waiting.requests.length,0);
  const delayedPayment=await boot({query:'?paid=1&paid_product='+slug,owner:false,fastWatch:true});
  assert(!delayedPayment.d.querySelector('#meditations a[href*="'+slug+'"]'));
  delayedPayment.grant(); await new Promise(r=>setTimeout(r,80));
  assert(delayedPayment.d.body.textContent.includes('Доступ открыт.'));
  assert(delayedPayment.d.querySelector('#meditations a[href*="'+slug+'"]'));
  assert.equal(delayedPayment.requests.length,0,'no ticket before opening a practice');
  const timeout=await boot({query:'?paid=1&paid_product='+slug,owner:false,fastWatch:true});
  await new Promise(r=>setTimeout(r,200));
  assert(timeout.d.body.textContent.includes('Подтверждение оплаты пока не получено.'));
  assert(timeout.d.body.textContent.includes('Обновить статус'));
  assert(!timeout.d.body.textContent.includes('Доступ открыт.'));
  const stoppedWatch=await boot({query:'?paid=1&paid_product='+slug,owner:false,fastWatch:true});
  await stoppedWatch.signOut(); stoppedWatch.grant();
  const queries=stoppedWatch.filters.filter(x=>x.join(':')==='entitlements:user_id:buyer').length;
  await new Promise(r=>setTimeout(r,70));
  assert.equal(stoppedWatch.filters.filter(x=>x.join(':')==='entitlements:user_id:buyer').length,queries);
  assert(!stoppedWatch.d.body.textContent.includes('Доступ открыт.'));
  const confirmed=await boot({query:'?paid=1&paid_product='+slug});
  assert(confirmed.d.body.textContent.includes('Доступ открыт.'));
  assert(!confirmed.d.body.textContent.includes('Обновить статус'));
  const unknown=await boot({query:'?paid=1&paid_product=wrong-slug'});
  assert(!unknown.d.body.textContent.includes('Доступ открыт.'));
  const generic=await boot({query:'?paid=1'});
  assert(generic.d.body.textContent.includes('Подтверждённые покупки'));
  assert(!generic.d.body.textContent.includes('Доступ открыт.'));
  const product=await boot({query:'?product='+slug});
  assert.equal(product.d.querySelector('audio').getAttribute('src'),'https://olga-med-audio.ol-de2.workers.dev/s/synthetic');
  assert.equal(product.requests[0].auth,'Bearer synthetic-buyer');
  const audio=product.d.querySelector('audio');await product.signOut();
  assert.equal(audio.getAttribute('src'),null);assert(!product.d.querySelector('audio'));
  const notOwned=await boot({query:'?product='+slug+'&paid=1',owner:false});
  assert.equal(notOwned.requests.length,0);assert(!notOwned.d.querySelector('audio'));
  const denied=await boot({query:'?product='+slug,denyTicket:true});
  assert(!denied.d.querySelector('audio').getAttribute('src'));
  assert(denied.d.body.textContent.includes('Не удалось подтвердить доступ'));
  const late=await boot({query:'?product='+slug,holdProduct:true});await late.signOut();late.unblock();await tick();
  assert.equal(late.requests.length,0);assert(!late.d.querySelector('audio'));
  for(const x of [mine,other,waiting,delayedPayment,timeout,stoppedWatch,confirmed,unknown,generic,product,notOwned,denied,late])x.dom.window.close();
  console.log('PASS: own library, entitlement gating, paid URL cannot unlock, payment return status and bounded automatic refresh based on server entitlement, ticket contract, denial, logout disposal, stale product response');
})().catch(e=>{console.error(e);process.exitCode=1;});
