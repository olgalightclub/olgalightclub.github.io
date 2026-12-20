// No live submissions, credentials, payments or remote analytics.
// Run against a loopback copy of the current site with all external requests intercepted.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8080');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname),'loopback required');
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [390,768,1024,1440]){
      const ctx=await browser.newContext({viewport:{width,height:1000}});
      const forbidden=[],errors=[];
      let ga=0;
      await ctx.route('**/*',route=>{
        const req=route.request(),u=new URL(req.url());
        if(!['GET','HEAD'].includes(req.method())){forbidden.push(req.method());return route.abort();}
        if(u.origin===base.origin)return route.continue();
        if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtag/js'){
          ga++;return route.fulfill({contentType:'text/javascript',body:''});
        }
        return route.abort();
      });
      const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.name+': '+e.message.slice(0,160)));
      const go=path=>p.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});
      const noOverflow=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      try{
        await go('/');
        await p.getByRole('button',{name:'Отказаться',exact:true}).click();
        assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0);
        assert.equal(ga,0);
        assert.equal(await noOverflow(),true);
        for(const id of ['club','about','register','community','subscribe'])assert.equal(await p.locator('#'+id).count(),1);
        assert.equal(await p.locator('#exhale-button').getAttribute('href'),'/vydykhay.html');
        assert.ok(await p.locator('a[href="https://olgalightclub.com/marina-profile.html"]').count()>=1);
        assert.equal(await p.locator('#sender-signup').getAttribute('data-sender-form-id'),'b7a461011dd3998foF4');
        if(width===390){
          const menu=p.locator('button.menu[aria-controls="nav"]');
          assert.equal(await menu.getAttribute('aria-expanded'),'false');
          await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
          assert.equal(await p.locator('#nav').isVisible(),true);
          await p.locator('#nav a[href="#events"]').click();
          assert.ok(p.url().endsWith('#events'));
        }
        await p.reload({waitUntil:'domcontentloaded'});
        assert.equal(await p.locator('#analytics-consent-banner').count(),0);
        assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0);
        await go('/codes/freedom/');
        const save=p.locator('[data-save-code="freedom"]');
        await save.click();assert.equal(await save.getAttribute('aria-pressed'),'true');
        assert.equal(await noOverflow(),true);
        assert.equal(await p.locator('a[hreflang="en"][href="/en/codes/freedom/"]').count(),1);
        await go('/my-codes/');
        const item=p.locator('#saved-codes a[href="/codes/freedom/"]');
        assert.equal(await item.innerText(),'Код свободы');
        await item.click();await save.click();
        assert.equal(await save.getAttribute('aria-pressed'),'false');
        await go('/my-codes/');assert.equal(await p.locator('#saved-codes a').count(),0);
        assert.equal(await noOverflow(),true);
        await p.locator('[data-analytics-settings]').click();
        await p.getByRole('button',{name:'Разрешить аналитику',exact:true}).click();
        await p.locator('script[src*="googletagmanager"]').waitFor({state:'attached'});
        assert.equal(await p.locator('script[src*="googletagmanager"]').count(),1);
        await p.reload({waitUntil:'domcontentloaded'});
        await p.locator('script[src*="googletagmanager"]').waitFor({state:'attached'});
        assert.equal(await p.locator('script[src*="googletagmanager"]').count(),1);
        assert.deepEqual(forbidden,[]);assert.deepEqual(errors,[]);
        console.log('PASS '+width+'px: current home/mobile navigation, five historic anchors, preserved event and signup identifiers, saved code add/remove, bilingual link, reject/accept consent, no real outbound submissions or analytics');
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
