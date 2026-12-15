const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = 'https://abcracing.github.io/Monthly-TT-challenge/';
const fs=require('node:fs');
const crypto=require('node:crypto');
(async () => {
  for(const path of ['manifest.webmanifest','assets/app-icon-180.png','assets/app-icon-192.png','assets/app-icon-512.png','assets/app-icon-maskable.png']){
    const response=await fetch(root+path,{cache:'no-store'});
    assert.equal(response.status,200);
    const live=Buffer.from(await response.arrayBuffer()),expected=fs.readFileSync(path);
    assert.equal(crypto.createHash('sha256').update(live).digest('hex'),crypto.createHash('sha256').update(expected).digest('hex'));
    console.log('PASS live exact asset '+path);
  }
  const browser = await chromium.launch({headless:true});
  try {
    for (const viewport of [{width:1440,height:900},{width:393,height:852},{width:360,height:800}]) {
      const page = await browser.newPage({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500,deviceScaleFactor:viewport.width<500?3:1});
      await page.route('**/*',route=>route.request().url().startsWith(root)?route.continue():route.abort());
      const response = await page.goto(root,{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200);
      assert.ok(await page.locator('#desktop-standings').count());
      assert.ok(await page.locator('#mobile-standings').count());
      assert.ok(await page.locator('#leaderboard-checked').count());
      assert.equal(await page.locator('link[rel=manifest]').getAttribute('href'),'manifest.webmanifest');
      const result = await page.evaluate(async()=>{
        const manifestURL=document.querySelector('link[rel=manifest]').href;
        const r=await fetch(manifestURL);const m=await r.json();
        const images=await Promise.all([...m.icons.map(i=>({url:new URL(i.src,manifestURL).href,expected:Number(i.sizes.split('x')[0])})),{url:document.querySelector('link[rel=apple-touch-icon]').href,expected:180}].map(i=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve({expected:i.expected,width:img.naturalWidth,height:img.naturalHeight});img.onerror=reject;img.src=i.url;})));
        return {m,scope:new URL(m.scope,manifestURL).href,start:new URL(m.start_url,manifestURL).href,images,secure:isSecureContext,sw:(await navigator.serviceWorker.getRegistrations()).length};
      });
      assert.equal(result.m.name,'ABC Racing');assert.equal(result.m.display,'standalone');assert.equal(result.scope,root);assert.equal(result.start,root);assert.equal(result.secure,true);assert.equal(result.sw,0);
      assert.ok(result.images.every(x=>x.width===x.expected&&x.height===x.expected));
      const session=await page.context().newCDPSession(page);
      const errors=await session.send('Page.getInstallabilityErrors');
      assert.deepEqual(errors.installabilityErrors,[]);
      await page.locator('a[href="help.html#install-app"]').click();
      await page.waitForURL(root+'help.html#install-app');
      assert.equal(await page.locator('#install-app h2').innerText(),'Install the ABC Racing app');
      for(const path of ['index.html','archive.html','championship.html','about.html','join.html','help.html','whats-new.html']){
        const r=await page.goto(root+path,{waitUntil:'domcontentloaded'});
        assert.equal(r.status(),200);assert.ok(await page.locator('nav').count());assert.ok(await page.locator('main').count());
        if(path!=='whats-new.html') assert.equal(await page.locator('link[rel=manifest]').count(),1);
      }
      console.log('PASS live browser acceptance '+JSON.stringify(viewport));await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});