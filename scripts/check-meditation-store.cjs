// Synthetic storefront fixture only. Does not publish a product or initiate a payment.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require(process.env.JSDOM_MODULE || 'jsdom');
(async () => {
  const dom = new JSDOM('<div id="olgalight-store" data-type="meditation"></div>', { url: 'https://example.test/account/meditations/', runScripts: 'outside-only' });
  const w = dom.window;
  w.HTMLMediaElement.prototype.load = function () {};
  const id = '780d65b7-23c0-4a03-ac6e-0b6153000d2c';
  const product = { id, slug: 'proshchenie-i-prinyatie-roditeley', title: 'Прощение и принятие родителей', cover_url: '/approved.webp', type: 'meditation', product_assets: [], product_bundle_items: [], stripe_price_id: null, price_usd_cents: 1500, tribute_url: 'https://web.tribute.tg/p/OGF', price_rub: 1500 };
  const q = { select() { return q; }, eq() { return q; }, in() { return q; }, order: async () => ({ data: [product] }) };
  w.CONFIG = { supabaseUrl: 'https://example.test', supabaseAnonKey: 'synthetic' };
  w.supabase = { createClient: () => ({ from: () => q, auth: { getSession: async () => ({ data: { session: null } }) }, functions: { invoke() { throw new Error('unexpected backend request'); } } }) };
  const helper = fs.readFileSync(__dirname + '/../account/meditation-audio.js', 'utf8').replace(/^export /gm, '');
  const store = fs.readFileSync(__dirname + '/../account/meditations/store.js', 'utf8').replace(/^import .*;$/gm, '');
  w.eval(helper + '\n' + store);
  await new Promise((r) => setTimeout(r, 10));
  const d = w.document, audio = d.querySelector('audio');
  assert(audio.src.includes('/preview/proshchenie-i-prinyatie-roditeley'));
  assert.equal(d.querySelector('h3').className, 'sr-only');
  assert(d.body.textContent.includes('Фрагмент практики'));
  assert(d.body.textContent.includes('мягко вернитесь'));
  assert.equal(d.querySelectorAll('a[href="https://web.tribute.tg/p/OGF"]').length, 1);
  const buyButton = [...d.querySelectorAll('button')].find(b => b.textContent === 'Купить');
  const panel = d.getElementById(buyButton.getAttribute('aria-controls'));
  assert.equal(panel.hidden, true);
  assert.equal(buyButton.getAttribute('aria-expanded'), 'false');
  buyButton.click();
  assert.equal(panel.hidden, false);
  assert.equal(buyButton.getAttribute('aria-expanded'), 'true');
  assert.equal([...panel.querySelectorAll('button')].find(b => b.textContent === 'Оплатить $15').disabled, false);
  assert.equal(panel.querySelector('a[href="https://web.tribute.tg/p/OGF"]').textContent.replace(/\s/g, ' '), 'Оплатить 1 500 ₽');
  assert(panel.textContent.includes('с тем же email'));
  buyButton.click(); assert.equal(panel.hidden, true);
  audio.dispatchEvent(new w.Event('error'));
  assert(d.body.textContent.includes('Не удалось загрузить фрагмент'));
  const retry = d.querySelector('button'); assert.equal(retry.hidden, false);
  retry.click(); assert.equal(retry.hidden, true);
  dom.window.close();
  const cancelled = new JSDOM('<div id="olgalight-store" data-type="meditation"></div>', {url:'https://example.test/account/meditations/?cancelled=1#'+product.slug,runScripts:'outside-only'});
  const cw=cancelled.window;
  let scrolled = null;
  cw.HTMLElement.prototype.scrollIntoView = function () { scrolled = this.id; };
  cw.HTMLMediaElement.prototype.load=function(){};
  cw.CONFIG=w.CONFIG; cw.supabase=w.supabase;
  cw.eval(helper+'\n'+store);
  await new Promise(r=>setTimeout(r,10));
  assert(cw.document.body.textContent.includes('Оплата не завершена.'));
  assert.equal(scrolled, product.slug, 'async catalog load must scroll to the requested card');
  assert([...cw.document.querySelectorAll('button')].some(b=>b.textContent==='Купить'));
  cancelled.window.close();
  const library = new JSDOM(fs.readFileSync(__dirname + '/../library/index.html', 'utf8'));
  const entry = library.window.document.querySelector('#paid-practices article');
  assert(entry && entry.querySelector('h3').textContent === product.title);
  assert.equal(entry.querySelector('a.btn').getAttribute('href'), '/account/meditations/#'+product.slug);
  assert.equal(entry.querySelector('img').getAttribute('src'), '/assets/meditations/'+product.slug+'.webp');
  assert.equal(library.window.document.querySelectorAll('#open-access article').length, 3);
  library.window.close();
  // Exercise alternate release states in a fresh synthetic DOM, without initiating payments.
  for (const [stripe, tribute] of [[false,false],[false,true],[true,false],[true,true]]) {
    const fixture = new JSDOM('<div id="olgalight-store" data-type="meditation"></div>', {url:'https://example.test/account/meditations/',runScripts:'outside-only'});
    const fw=fixture.window;
    fw.HTMLMediaElement.prototype.load=function(){};
    fw.CONFIG=w.CONFIG;
    const calls=[];
    fw.supabase={createClient:()=>({...w.supabase.createClient(),functions:{invoke:async(name,opts)=>{calls.push({name,slug:opts.body.slug});return {data:{url:'https://untrusted.example.test'},error:null};}}})};
    fw.eval(helper+'\n'+store.replace('{ stripe: true, tribute: true }', '{ stripe: '+stripe+', tribute: '+tribute+' }'));
    await new Promise(r=>setTimeout(r,10));
    const toggle=[...fw.document.querySelectorAll('button')].find(b=>b.textContent==='Купить');
    assert.equal(!!toggle,stripe||tribute);
    if(toggle){
      const p=fw.document.getElementById(toggle.getAttribute('aria-controls')); assert.equal(p.hidden,true);
      toggle.click(); assert.equal(p.hidden,false); assert.equal(calls.length,0);
      assert.equal([...p.querySelectorAll('button')].some(b=>b.textContent==='Оплатить $15'&&!b.disabled),stripe);
      assert.equal([...p.querySelectorAll('a')].some(a=>a.textContent.includes('₽')),tribute);
    }
    assert.equal(fw.document.querySelectorAll('a[href="https://web.tribute.tg/p/OGF"]').length,tribute?1:0);
    if(stripe){
      const buy=[...fw.document.querySelectorAll('button')].find(b=>b.textContent==='Оплатить $15');
      buy.click(); await new Promise(r=>setTimeout(r,10));
      assert.deepEqual(calls,[{name:'stripe-parents-live',slug:product.slug}]);
      assert(fw.document.body.textContent.includes('Оплата сейчас недоступна'));
      assert.equal(buy.disabled,false);assert.equal(fw.location.origin,'https://example.test');
    } else assert.equal(calls.length,0);
    fixture.window.close();
  }
  console.log('PASS: first-practice preview without asset rows, accessible title, approved copy, cancel status, error/retry and independent provider gates (Stripe on, Tribute on), exact isolated checkout route and untrusted URL rejection');
})().catch((e) => { console.error(e); process.exitCode = 1; });
