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
  // The vendor stub lives on the local server, not in a browser route, so
  // WebKit's network stack can handle public media without interception.
  if (pathname === '/account/vendor/supabase-2.120.0.js') {
    return res.writeHead(200, {'Content-Type':'text/javascript'}).end('');
  }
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
      const blocked = [], mediaResponses = [], errors = [], failedMedia = [], publicRequests = [];
      let page, phase='setup';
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
        // Route only *unexpected* external URLs. Continuing an intercepted
        // native media request can itself interfere with WebKit/GStreamer.
        // The local server and exact public MP3 use the browser network stack.
        await context.route(u => u.origin !== origin && u.href !== publicPreview, route => {
          blocked.push(route.request().resourceType());
          return route.abort();
        });
        page = await context.newPage();
        page.on('request', request => {
          if (request.url() === publicPreview) publicRequests.push({
            method:request.method(), hasAuthorization:!!request.headers().authorization,
            hasCookie:!!request.headers().cookie, range:request.headers().range||'',
          });
        });
        page.on('requestfailed', request => {
          if (request.url() === publicPreview) failedMedia.push(request.failure()?.errorText || 'failed');
        });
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
          const a=document.querySelector('audio');window.previewEvents=[];
          for(const name of ['loadstart','abort','emptied','error','loadedmetadata','loadeddata','canplay','playing','pause','waiting','stalled','seeking','seeked']){
            a.addEventListener(name,()=>{if(window.previewEvents.length<30)window.previewEvents.push({name,ready:a.readyState,network:a.networkState,error:a.error?.code||0,time:a.currentTime});});
          }
          const button = document.createElement('button');
          button.id = 'preview-test-play';
          button.textContent = 'Local test play';
          window.previewAttempt=0;
          button.onclick=()=>{
            const attempt=++window.previewAttempt;
            window.previewPlayResult={attempt,status:'pending'};
            document.querySelector('audio').play().then(()=>{
              window.previewPlayResult={attempt,status:'resolved'};
            },error=>{
              window.previewPlayResult={attempt,status:'rejected',error:error.name};
            });
          };
          document.body.append(button);
        });
        // Do not pause/seek after clock movement alone: some engines can
        // advance currentTime while play() is still pending. Pausing then
        // aborts that earlier promise and contaminates the subsequent seek.
        let attempt=0;
        async function playAndAdvance(from){
          attempt++;
          await page.locator('#preview-test-play').click();
          await page.waitForFunction(n=>window.previewPlayResult?.attempt===n&&window.previewPlayResult.status!=='pending',attempt,{timeout:60000});
          assert.deepEqual(await page.evaluate(()=>window.previewPlayResult),{attempt,status:'resolved'});
          await page.waitForFunction(t=>{
            const a=document.querySelector('audio');return a&&!a.paused&&!a.seeking&&a.currentTime>t+.3&&a.readyState>=2;
          },from,{timeout:30000});
        }
        phase='initial-play';
        await playAndAdvance(0);
        const duration = await player.evaluate(a=>a.duration);
        assert.ok(Number.isFinite(duration) && Math.abs(duration-554.640)<1.0, 'preview duration should match approved 9:14.64');
        for (const seek of [300, 548]) {
          phase='seek-'+seek;
          await player.evaluate((a,t)=>{a.pause();a.currentTime=t;},seek);
          await page.waitForFunction(t=>{
            const a=document.querySelector('audio');
            return a && !a.seeking && Math.abs(a.currentTime-t)<.5 && a.readyState>=2;
          },seek,{timeout:60000});
          await playAndAdvance(seek);
        }
        await player.evaluate(a=>a.pause());
        assert.equal(await player.evaluate(a=>a.error?.code||0),0);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.ok(mediaResponses.some(r=>[200,206].includes(r.status)&&r.type.startsWith('audio/mpeg')),'actual MP3 response expected');
        assert.ok(mediaResponses.some(r=>r.status===206&&/^bytes \d+-\d+\/17749292$/.test(r.range)),'actual HTTP Range response expected');
        assert.ok(publicRequests.length>0 && publicRequests.every(r=>['GET','HEAD'].includes(r.method)&&!r.hasAuthorization&&!r.hasCookie),'public media without credentials expected');
        assert.deepEqual(blocked,[]);
        assert.deepEqual(errors,[]);
        console.log('PASS '+engine+' '+width+'px public MP3: duration '+duration.toFixed(3)+'s; native play + seek at 300/548s; actual audio/mpeg and 206; no payment or private requests; local fixture catalog.');
      } catch (error) {
        const state=page?await page.evaluate(()=>{
          const a=document.querySelector('audio');return a?{ready:a.readyState,network:a.networkState,error:a.error?.code||0,mp3:a.canPlayType('audio/mpeg'),paused:a.paused,time:a.currentTime,duration:Number.isFinite(a.duration)?a.duration:null,playResult:window.previewPlayResult||null,events:window.previewEvents||[]}:null;
        }).catch(()=>null):null;
        console.error(JSON.stringify({engine,width,phase,state,publicRequests,mediaResponses,failedMedia,blocked,errors}));
        throw error;
      } finally { await context.close(); }
    }
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error.message);server.close();process.exitCode=1;});
