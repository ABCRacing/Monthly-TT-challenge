const assert = require('node:assert/strict');
const {webkit,devices}=require('playwright');
const root='https://abcracing.github.io/Monthly-TT-challenge/';
(async()=>{
 const browser=await webkit.launch({headless:true});
 try{
 for(const [name,viewport] of [['portrait',{width:393,height:852}],['landscape',{width:852,height:393}]]){
  const context=await browser.newContext({...devices['iPhone 13'],viewport,screen:viewport});
  const page=await context.newPage();
  await page.route('**/*',route=>route.request().url().startsWith(root)?route.continue():route.abort());
  const response=await page.goto(root,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200);
  const app=await page.evaluate(async()=>{
    const u=document.querySelector('link[rel=manifest]').href;
    const m=await (await fetch(u)).json();
    const icon=document.querySelector('link[rel=apple-touch-icon]').href;
    const images=await Promise.all([icon,...m.icons.map(i=>new URL(i.src,u).href)].map(url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve([im.naturalWidth,im.naturalHeight]);im.onerror=reject;im.src=url;})));
    return {name:m.name,display:m.display,scope:new URL(m.scope,u).href,images,secure:isSecureContext,sw:(await navigator.serviceWorker.getRegistrations()).length};
  });
  assert.equal(app.name,'ABC Racing');assert.equal(app.display,'standalone');assert.equal(app.scope,root);assert.equal(app.secure,true);assert.equal(app.sw,0);assert.deepEqual(app.images,[[180,180],[192,192],[512,512],[512,512]]);
  assert.ok(await page.locator('#leaderboard-checked').count());
  assert.ok(await page.locator('#desktop-standings').count());assert.ok(await page.locator('#mobile-standings').count());
  for(const path of ['championship.html','archive.html','about.html','help.html','join.html','whats-new.html','results/2026-11.html']){
   const res=await page.goto(root+path,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
   assert.ok(await page.locator('nav').count());assert.ok(await page.locator('main').count());
  }
  await page.goto(root+'help.html#install-app',{waitUntil:'domcontentloaded'});assert.ok(await page.locator('#install-app').isVisible());
  await page.goto(root,{waitUntil:'domcontentloaded'});assert.ok(await page.locator('a[href="help.html#install-app"]').count());
  console.log('PASS live WebKit '+name+' '+JSON.stringify(viewport));await context.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});