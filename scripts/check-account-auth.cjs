// Regression checks for pending email OTP, profile names and an opt-in newsletter.
// No real emails, user records or subscriptions are created.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require(process.env.JSDOM_MODULE || 'jsdom');
const source = fs.readFileSync(new URL('../account/account.js', 'file://' + __filename), 'utf8').replace(/^import \{ FIRST_PRACTICE, ticketAudio \}.*;$/m, fs.readFileSync(new URL('../account/meditation-audio.js', 'file://' + __filename), 'utf8').replace(/^export /gm, ''))
 .replace(/^import \{ FIRST_PRACTICE_SLUG, watchEntitlement \}.*;$/m, fs.readFileSync(new URL('../account/payment-status.js', 'file://' + __filename), 'utf8').replace(/^export /gm, ''))
 .replace(/^import .*;$/gm, '');
const pause = () => new Promise(r => setTimeout(r, 10));
async function boot({ query='', pending, session: initialSession = null, otpError = null, verifyError = null } = {}) {
 const dom = new JSDOM('<main id="app"></main><a id="contact"></a><button id="logout" hidden></button>', { url:'https://example.test/account/'+query, runScripts:'outside-only' });
 const w = dom.window; let session = initialSession, listener, profile = { name: initialSession ? 'Анна Светлова' : null };
 const calls = { sent:[], verified:[], updates:[] };
 if(pending) w.localStorage.setItem('olgalight.pendingLogin.v1', JSON.stringify(pending));
 const sb = { auth:{
  getSession: async()=>({data:{session}}),
  onAuthStateChange: cb => { listener=cb; },
  signInWithOtp: async x => { calls.sent.push(x); return {error:otpError}; },
  verifyOtp: async x => {
   calls.verified.push(x); if(verifyError)return {error:verifyError};
   session={user:{id:'test-user', email:x.email, user_metadata:{}}};
   listener('SIGNED_IN',session); return {data:{session},error:null};
  },
  updateUser: async ({data}) => { Object.assign(session.user.user_metadata,data); return {error:null}; },
  signOut: async()=>{session=null;listener('SIGNED_OUT',null);return {error:null};}
 }, rpc:async()=>({error:null}), from(table){
  let update;
  const q = {select(){return q;},eq(){return q;},is(){return q;},order(){return q;},
   update(v){update=v;calls.updates.push(v);return q;},
   single:async()=>{ if(update)Object.assign(profile,update);return {data:update?{id:'test-user'}:profile,error:null};},
   then(resolve,reject){return Promise.resolve({data:[],error:null}).then(resolve,reject);}
  };return q;
 }};
 w.CONFIG={supabaseUrl:'https://example.test',supabaseAnonKey:'test',telegramEnabled:false,contactEmail:'test@example.test'};
 w.supabase={createClient:()=>sb};w.eval(source);await pause();
 return {w,calls,async submit(){w.document.querySelector('#app form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await pause();}, async route(){await w.eval('route()');await pause();}, async emit(event){listener(event,session);await pause();}};
}
(async()=>{
 const x=await boot();const d=x.w.document;
 assert.equal(d.querySelector('h1').textContent,'Вход в личный кабинет');
 assert.deepEqual([...d.querySelectorAll('#app label')].map(x=>x.textContent),['Имя','Фамилия','Email']);
 assert.deepEqual([...d.querySelectorAll('#app button')].map(x=>x.textContent),['Получить код']);
 assert(d.querySelector('#first-name') && d.querySelector('#last-name'));
 const payment=await boot({query:'?paid=1&paid_product=proshchenie-i-prinyatie-roditeley'});
 assert(payment.w.document.body.textContent.includes('Войдите с email, который указали при оплате'));
 assert(!payment.w.document.body.textContent.includes('Доступ открыт'));
 assert(!payment.w.document.querySelector('audio'));
 const gift=await boot({query:'?get=test-gift'});
 assert(gift.w.document.body.textContent.includes('Войдите, и подарок'));
 assert(!d.body.textContent.includes('указали при оплате'));
 const forged=await boot({query:'?paid=0'});
 assert(!forged.w.document.body.textContent.includes('указали при оплате'));
 d.querySelector('#first-name').value='Анна';d.querySelector('#last-name').value='Светлова';d.querySelector('#email').value='anna@example.test';
 await x.submit();assert(d.querySelector('#code'));assert.equal(x.calls.sent.length,1);
 d.querySelector('#code').value='123456';await x.emit('SIGNED_IN');assert.equal(d.querySelector('#code').value,'123456');
 await x.route();assert(d.querySelector('#code'),'a route refresh must restore the pending code step');
 const pending=JSON.parse(x.w.localStorage.getItem('olgalight.pendingLogin.v1'));
 const refreshed=await boot({pending});assert(refreshed.w.document.querySelector('#code'),'a reload or another tab restores the code step');
 d.querySelector('#code').value='123456';await x.submit();await pause();
 assert(d.body.textContent.includes('Добро пожаловать, Анна!'));
 assert(x.calls.updates.some(v=>v.name==='Анна Светлова'));
 assert.equal(x.w.localStorage.getItem('olgalight.pendingLogin.v1'),null);
 const form=d.querySelector('.newsletter-card form');assert(form);assert.equal(form.method,'post');assert.equal(form.target,'_blank');
 assert.equal(form.querySelector('[name="MERGE0"]').value,'anna@example.test');assert.equal(form.querySelector('[name="MERGE1"]').value,'Анна');
 assert.equal(form.querySelector('[name="u"]').value,'0c55be8130b15e6921b5e93b4');assert.equal(form.querySelector('[name="id"]').value,'080aca0a28');
 d.querySelector('.newsletter-close').click();assert(!d.querySelector('.newsletter-prompt'));assert(d.querySelector('.newsletter-card'));
 const bad=await boot({pending,verifyError:{code:'otp_expired'}});bad.w.document.querySelector('#code').value='123456';await bad.submit();
 assert(bad.w.document.querySelector('#code'));assert(bad.w.document.body.textContent.includes('Код не подошёл'));
 const expired=await boot({pending:{...pending,sentAt:Date.now()-16*60*1000}});assert(!expired.w.document.querySelector('#code'));
 const existing=await boot({session:{user:{id:'known-user',email:'known@example.test',user_metadata:{}}}});
 assert(existing.w.document.querySelector('#last-name'),'old profiles collect missing names without sending a second OTP');
 for(const t of [x,refreshed,bad,expired,existing,payment,gift,forged])t.w.close();
 console.log('PASS: purchase-return and gift sign-in guidance, registration names, pending OTP across auth events/reroute/reload, successful sign-in, expired OTP, profile completion, personalised greeting, optional newsletter and dismissal. No live submissions.');
})().catch(e=>{console.error(e);process.exitCode=1;});
