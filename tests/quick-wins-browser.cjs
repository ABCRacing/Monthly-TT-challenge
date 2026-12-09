'use strict';
// Isolated full-homepage browser checks. No production writes or credentials.
const {chromium,firefox,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.cwd();
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const f=path.resolve(root,'.'+url.pathname);
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
  const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
  res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
const cases=[
 ['Europe/London','2026-12-25T12:00:00Z','Happy Christmas'],
 ['Pacific/Kiritimati','2026-12-24T12:00:00Z','Happy Christmas'],
 ['Pacific/Honolulu','2026-12-26T08:00:00Z','Happy Christmas'],
 ['Pacific/Honolulu','2026-12-25T08:00:00Z',null],
 ['Asia/Kolkata','2026-12-31T19:00:00Z','Happy New Year'],
 ['Australia/Sydney','2026-12-31T14:00:00Z','Happy New Year'],
 ['America/Los_Angeles','2027-01-01T07:00:00Z',null],
 ['Asia/Tokyo','2027-01-01T15:10:00Z',null],
 ['Europe/London','2027-01-02T10:00:00Z',null],
 ['Europe/London','2027-12-25T12:00:00Z','Happy Christmas'],
 ['Europe/London','2026-12-25T12:00:00Z',null,'stale'],
 ['Europe/London','2026-12-25T12:00:00Z',null,'missing'],
 ['Europe/London','2026-12-25T12:00:00Z',null,'error'],
 ['Europe/London','2026-12-25T12:00:00Z',null,'skew'],
 ['Europe/London','2026-12-25T12:00:00Z',null,'malformed'],
 ['Europe/London','2026-12-25T23:59:59Z',null],
 ['Europe/London','2027-01-01T23:59:50Z','Happy New Year','expiry'],
 ['Europe/London','2026-12-25T12:00:00Z','Happy Christmas','restore']
];
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 let count=0;
 try{
 for(const [engine,type] of Object.entries({chromium,firefox,webkit})){
  const browser=await type.launch({headless:true});
  try{
   for(const width of [320,1440]){
    for(const [zone,stamp,expected,mode] of cases){
     const context=await browser.newContext({viewport:{width,height:900},timezoneId:zone});
     try{
      const page=await context.newPage(), errors=[];let requests=0;
      page.on('pageerror',e=>errors.push(e.message));
      await page.clock.install({time:new Date(stamp)});
      await page.route('**/*',async route=>{
       const req=route.request(),url=req.url();
       if(!url.startsWith(origin+'/'))return route.abort();
       if(req.method()==='HEAD'){
        requests++;
        if(mode==='error')return route.fulfill({status:503});
        const now=await page.evaluate(()=>Date.now());
        const headers={'age':mode==='stale'?'120':'0'};
        if(mode!=='missing')headers.date=mode==='malformed'?'2026-12-25':new Date(now+(mode==='skew'?3600000:0)).toUTCString();
        return route.fulfill({status:200,headers});
       }
       return route.continue();
      });
      await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
      await page.clock.runFor(500);
      const greeting=page.locator('#abc-festive-greeting');
      if(expected){await greeting.waitFor({state:'visible',timeout:5000});assert.ok((await greeting.textContent()).startsWith(expected));}
      else{await page.clock.runFor(1000);assert.equal(await greeting.isVisible(),false);}
      if(!expected&&!mode&&!stamp.includes('23:59:59'))assert.equal(requests,0,'ordinary day must not request clock');
      if(mode==='expiry'){await page.clock.runFor(12000);assert.equal(await greeting.isVisible(),false);}
      if(mode==='restore'){
       const before=requests;
       await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
       assert.equal(await greeting.isVisible(),false);
       await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
       await greeting.waitFor({state:'visible',timeout:5000});assert.ok(requests>before);
      }
      assert.equal(await page.locator('.brand-name strong').textContent(),'ABC RACING');
      assert.equal(await page.locator('#desktop-standings').count(),1);
      assert.equal(await page.locator('#mobile-standings').count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual(errors,[]);
      count++;console.log('PASS',engine,width,zone,stamp,mode||'normal');
     }finally{await context.close();}
    }
   }
  }finally{await browser.close();}
 }
 console.log('Full homepage browser cases passed:',count);
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
