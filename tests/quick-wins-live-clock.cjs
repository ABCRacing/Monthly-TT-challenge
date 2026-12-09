'use strict';
// Read-only check of the real GitHub Pages origin from all three browser engines.
// Production has no festive script yet: verify browser transport and existing homepage only.
const {chromium,firefox,webkit}=require('playwright');
const assert=require('node:assert/strict');
const origin='https://abcracing.github.io';
const url=origin+'/Monthly-TT-challenge/';
(async()=>{
 let count=0;
 for(const [engine,type] of Object.entries({chromium,firefox,webkit})){
  const browser=await type.launch({headless:true});
  try{
   for(const width of [320,1440]){
    const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
    try{
     const page=await context.newPage();
     // Do not contact Steam, Cloudflare, analytics or external assets.
     await page.route('**/*',route=>{
      const r=route.request(),u=new URL(r.url());
      return u.origin===origin&&u.pathname.startsWith('/Monthly-TT-challenge/')&&['GET','HEAD'].includes(r.method())?route.continue():route.abort();
     });
     const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
     assert.ok(response&&response.ok());
     assert.equal(await page.locator('.brand-name strong').textContent(),'ABC RACING');
     assert.equal(await page.locator('#desktop-standings').count(),1);
     assert.equal(await page.locator('#mobile-standings').count(),1);
     const clock=await page.evaluate(async()=>{
      const start=performance.now();
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
      try{
       const r=await fetch(location.pathname+'?abc-clock='+encodeURIComponent(String(Date.now())),{method:'HEAD',cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
       return {secure:isSecureContext,status:r.status,stamp:r.headers.get('Date'),age:r.headers.get('Age'),elapsed:performance.now()-start,wall:Date.now()};
      }finally{clearTimeout(timeout);}
     });
     console.log('Browser live clock',engine,width,JSON.stringify(clock));
     assert.equal(clock.secure,true);
     assert.equal(clock.status,200);
     assert.ok(Number.isFinite(Date.parse(clock.stamp)));
     assert.equal(new Date(Date.parse(clock.stamp)).toUTCString(),clock.stamp);
     assert.ok(clock.elapsed>=0&&clock.elapsed<=5000);
     assert.ok(Math.abs(clock.wall-Date.parse(clock.stamp))<=90000);
     assert.ok(clock.age===null||(/^\d+$/.test(clock.age)&&Number(clock.age)<=2));
     count++;
    }finally{await context.close();}
   }
  }finally{await browser.close();}
 }
 console.log('Live production-origin browser checks passed:',count);
})().catch(e=>{console.error(e);process.exitCode=1;});
