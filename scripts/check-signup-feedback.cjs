// Run real supabase-js against mocked HTTP responses. No real email, account or subscription.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require(process.env.JSDOM_MODULE || 'jsdom');
const root = require('node:path').resolve(__dirname, '..');
const source = fs.readFileSync(root + '/account/account.js', 'utf8').replace(/^import .*;$/gm, '');
const vendor = fs.readFileSync(root + '/account/vendor/supabase-2.120.0.js', 'utf8');
const pause = (ms = 30) => new Promise(r => setTimeout(r, ms));
async function boot(kind = 'success') {
  const dom = new JSDOM('<main id="app"></main><a id="contact"></a><button id="logout" hidden></button>', {url:'https://example.test/account/',runScripts:'outside-only'});
  const w = dom.window;
  const calls = [];
  w.CONFIG = {supabaseUrl:'https://mock.example.test',supabaseAnonKey:'test-publishable',contactEmail:'help@example.test'};
  w.Headers = Headers; w.Request = Request; w.Response = Response;
  w.HTMLElement.prototype.scrollIntoView = function() {};
  const nativeTimeout = w.setTimeout.bind(w);
  w.setTimeout = (cb, delay, ...args) => nativeTimeout(cb, delay === 20000 ? 50 : delay, ...args);
  w.fetch = async (input, init) => {
    const url = String(input);
    calls.push({url,init});
    assert(url.startsWith(w.CONFIG.supabaseUrl + '/auth/v1/'), 'unexpected request');
    if (kind === 'pending' || kind === 'timeout') return new Promise((resolve,reject) => {
      init.signal.addEventListener('abort',()=>reject(new w.DOMException('Aborted','AbortError')),{once:true});
    });
    if (kind === 'network') throw new w.TypeError('Failed to fetch');
    if (kind === 'rate') return new Response(JSON.stringify({code:'over_email_send_rate_limit',msg:'rate limited'}), {status:429,headers:{'Content-Type':'application/json'}});
    return new Response(JSON.stringify({id:'fake-user',email:'test@example.test',identities:[{id:'fake-identity'}]}), {status:200,headers:{'Content-Type':'application/json'}});
  };
  w.eval(vendor); w.eval(source); await pause();
  [...w.document.querySelectorAll('button')].find(b=>b.textContent==='Создать кабинет').click();
  const d=w.document;
  d.querySelector('#first-name').value='Тест'; d.querySelector('#last-name').value='Проверка';
  d.querySelector('#email').value='test@example.test'; d.querySelector('#password').value='MockOnlyPassword12';
  d.querySelector('#newsletter-consent').checked=true;
  const submit=()=>d.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  return {w,d,calls,submit,close:()=>w.close()};
}
(async()=>{
  const success=await boot();success.submit();
  assert(success.d.body.textContent.includes('Создаём кабинет…'));
  assert(success.d.querySelector('form').getAttribute('aria-busy')==='true');
  await pause();assert.equal(success.d.querySelector('h1').textContent,'Подтверди email');
  assert(!success.d.querySelector('#password'));assert(success.d.body.textContent.includes('Спам'));
  assert(success.d.body.textContent.includes('Перейти ко входу'));assert.equal(success.calls.length,1);
  const payload=JSON.parse(success.calls[0].init.body);assert.equal(payload.data.newsletter_opt_in,true);
  assert.equal(payload.data.first_name,'Тест');
  success.close();
  for(const kind of ['network','rate','timeout']){
    const x=await boot(kind);x.submit();x.submit();
    await pause(kind==='timeout'?150:40);
    assert.equal(x.calls.length,1,'no duplicate while request is pending');
    assert(x.d.querySelector('[role=status] .error'),kind+' shows error');
    assert.equal(x.d.querySelector('button[type=submit]').disabled,false);
    assert.equal(x.d.activeElement.getAttribute('role'),'status');
    assert.equal(x.d.querySelector('#first-name').value,'Тест','preserve entered fields on failure');
    assert(x.d.body.textContent.includes(kind==='rate'?'Подожди несколько минут':'обычном браузере'));
    x.close();
  }
  console.log('PASS: real SDK with mocked success, rate limit, network failure and aborted timeout; visible busy/error/confirmation steps, retry, duplicate suppression, unchanged consent payload. No live submissions.');
  process.exit(0); // The SDK's refresh scheduler otherwise keeps the mock process alive.
})().catch(e=>{console.error(e);process.exitCode=1;});
