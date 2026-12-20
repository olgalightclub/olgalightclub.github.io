// Actual public MP3 in the review-branch catalog. Product and auth are local
// fixtures; no checkout, customer session, private ticket or paid audio.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const engines = require('playwright');

const SOURCE = process.env.SITE_SOURCE || path.resolve(__dirname, '..');
const engine = process.env.BROWSER_ENGINE || 'chromium';
if (!['chromium', 'webkit'].includes(engine)) throw Error('unsupported browser');
const id = '780d65b7-23c0-4a03-ac6e-0b6153000d2c';
const slug = 'proshchenie-i-prinyatie-roditeley';
const publicPreview = 'https://olga-med-audio.ol-de2.workers.dev/preview/' + slug;
const catalog = '/account/meditations/';
const cover = '/assets/meditations/' + slug + '.webp';
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp'};
const allowedFiles = new Set([
  '/account/meditations/index.html', '/account/account.css', '/account/config.js',
  '/account/meditations/store.js', '/account/meditation-audio.js', cover,
]);
const server = http.createServer((req, res) => {
  let pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === catalog) pathname += 'index.html';
  if (!allowedFiles.has(pathname)) return res.writeHead(404).end();
  const file = path.join(SOURCE, pathname.slice(1));
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type': mime[path.extname(file)]});
  res.end(fs.readFileSync(file));
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await engines[engine].launch({headless:true});
  try {
    for (const width of [390, 1024]) {
      const context = await browser.newContext({viewport:{width,height:900}, hasTouch:width===390, isMobile:width===390, serviceWorkers:'block'});
      const blocked = [], mediaResponses = [], errors = [];
      try {
        await context.addInitScript(({id,slug,cover}) => {
          const fixture = {
            id, slug, cover_url:cover, title:'Прощение и принятие родителей',
            description:'Локальная тестовая карточка', type:'meditation', is_free:false,
            price_usd_cents:1500, price_rub:1500, stripe_price_id:'fixture-only',
            tribute_url:'https://example.invalid/fixture-only',
            product_assets:[], product_bundle_items:[], sort:1,
          };
          window.supabase = {createClient:()=>({
            auth:{getSession:async()=>({data:{session:null}})},
            functions:{invoke:async()=>{throw Error('unexpected provider invocation');}},
            from(table){
              if(table !== 'products') throw Error('unexpected DB query');
              const filters = {};
              const q = {
                select(){return q;}, eq(k,v){filters[k]=v;return q;},
                in(){return q;},
                order:async()=>({data:filters.status==='published'?[fixture]:[],error:null}),
              };
              return q;
            },
          })};
        }, {id,slug,cover});
        // Strict network allowlist. The only external request permitted is the
        // already-public preview, no auth headers, no private /s or /ticket.
        await context.route('**/*', async route => {
          const request = route.request(), u = new URL(request.url());
          if (u.origin === origin) {
            if (u.pathname === '/account/vendor/supabase-2.120.0.js') {
              return route.fulfill({status:200,contentType:'text/javascript',body:''});
            }
            return route.continue();
          }
          if (request.url() === publicPreview &&
              ['GET','HEAD'].includes(request.method()) &&
              !request.headers().authorization && !request.headers().cookie) {
            return route.continue();
          }
          // Don't print unexpected URLs that might include sensitive parameters.
          blocked.push(request.resourceType());
          return route.abort();
        });
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(error.name));
        page.on('response', response => {
          if (response.url() === publicPreview) mediaResponses.push({
            status:response.status(), type:response.headers()['content-type'] || '',
            range:response.headers()['content-range'] || '',
          });
        });
        await page.goto(origin + catalog, {waitUntil:'domcontentloaded'});
        const card = page.locator('#' + slug);
        await card.getByRole('heading', {name:'Прощение и принятие родителей'}).waitFor();
        const player = card.locator('audio');
        assert.equal(await player.count(),1);
        assert.equal(await player.getAttribute('src'),publicPreview);
        assert.equal(await card.getByText('Скоро в продаже', {exact:true}).count(),1);
        assert.equal(await card.getByRole('button',{name:/Купить/i}).count(),0);
        assert.equal(await card.locator('a[href*="tribute"]').count(),0);
        assert.equal(await card.getByText(/Это ознакомительный фрагмент/).count(),1);
        // Play through real user activation but do not retain screenshots/audio.
        await page.evaluate(() => {
          const button = document.createElement('button');
          button.id = 'preview-test-play';
          button.textContent = 'Local test play';
          button.onclick=()=>document.querySelector('audio').play().catch(error=>{window.previewTestError=error.name;});
          document.body.append(button);
        });
        await page.locator('#preview-test-play').click();
        await page.waitForFunction(() => document.querySelector('audio')?.currentTime > .3 || window.previewTestError, null, {timeout:60000});
        assert.equal(await page.evaluate(()=>window.previewTestError||null),null);
        const duration = await player.evaluate(a=>a.duration);
        assert.ok(Number.isFinite(duration) && Math.abs(duration-554.640)<1.0, 'preview duration should match approved 9:14.64');
        for (const seek of [300, 548]) {
          await player.evaluate((a,t)=>{a.pause();a.currentTime=t;},seek);
          await page.waitForFunction(t=>{
            const a=document.querySelector('audio');
            return a && !a.seeking && Math.abs(a.currentTime-t)<.5 && a.readyState>=2;
          },seek,{timeout:60000});
          await page.locator('#preview-test-play').click();
          await page.waitForFunction(t=>document.querySelector('audio')?.currentTime>t+.25||window.previewTestError,seek,{timeout:30000});
          assert.equal(await page.evaluate(()=>window.previewTestError||null),null);
        }
        await player.evaluate(a=>a.pause());
        assert.equal(await player.evaluate(a=>a.error?.code||0),0);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.ok(mediaResponses.some(r=>[200,206].includes(r.status)&&r.type.startsWith('audio/mpeg')),'actual MP3 response expected');
        assert.ok(mediaResponses.some(r=>r.status===206&&/^bytes \d+-\d+\/17749292$/.test(r.range)),'actual HTTP Range response expected');
        assert.deepEqual(blocked,[]);
        assert.deepEqual(errors,[]);
        console.log('PASS '+engine+' '+width+'px public MP3: duration '+duration.toFixed(3)+'s; native play + seek at 300/548s; actual audio/mpeg and 206; no payment or private requests; local fixture catalog.');
      } finally { await context.close(); }
    }
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error.message);server.close();process.exitCode=1;});
