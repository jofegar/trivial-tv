const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false})));
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
 await page.click('[data-mode="quick"]');await page.click('#start');await page.waitForSelector('#answer0');
 const orig=await page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 const rows=await page.evaluate(()=>Object.keys(TrivialTest.bank).flatMap((category,cat)=>TrivialTest.bank[category].filter(q=>TRIVIA_PICTURES[q.id]).map(q=>({...q,cat,visual:TRIVIA_PICTURES[q.id]}))));
 assert(rows.length>=60);
 const selected=[rows.find(q=>q.id==='cuadro-Q45585')||rows.find(q=>q.topic==='cuadro'),rows.find(q=>q.topic==='montana')||rows.find(q=>q.topic!=='cuadro'),rows.reduce((a,b)=>a.q.length>b.q.length?a:b)];
 for(const q of selected){
  const s=JSON.parse(JSON.stringify(orig));s.question=q;s.stage='question';s.context={kind:'quick',cat:q.cat,active:0,respondent:0,time:0,responses:{},claims:[],bets:{}};
  await page.evaluate(s=>localStorage.setItem('trivial-tv-v2',JSON.stringify(s)),s);await page.reload();await page.click('#resume');await page.waitForSelector('.picture-question img');
  await page.waitForFunction(()=>document.querySelector('.visual-picture img').naturalWidth>0);
  assert(!await page.locator('.feedback').count());assert.equal(await page.locator('.visual-picture img').getAttribute('alt'),'Imagen de la pregunta');assert(!await page.locator('a[href="'+q.visual.sourceUrl+'"]').count());
  for(const [w,h] of [[1920,1080],[1280,720],[390,844]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(80);
   const report=await page.evaluate(()=>({img:document.querySelector('.visual-picture img').getBoundingClientRect().toJSON(),buttons:[...document.querySelectorAll('.answer')].map(e=>({bottom:e.getBoundingClientRect().bottom,right:e.getBoundingClientRect().right,height:e.clientHeight,scroll:e.scrollHeight})),width:document.documentElement.scrollWidth}));
   assert(report.img.height>100&&report.width<=w+1,JSON.stringify(report));assert(report.buttons.every(b=>b.right<=w&&b.height>=b.scroll-2),JSON.stringify(report));if(w>=1280)assert(report.buttons.every(b=>b.bottom<=h),JSON.stringify(report));if(q===selected[0])await page.screenshot({path:'/tmp/trivial33-picture-'+w+'.png'});
  }
  await page.setViewportSize({width:1920,height:1080});await page.click('#answer'+q.a);assert(await page.locator('a[href="'+q.visual.sourceUrl+'"]').count());assert(await page.locator('a[href="'+q.visual.licenseUrl+'"]').count());
 }
 assert.deepEqual(errors,[]);await browser.close();console.log('OK: real painting and other image questions load locally, responsive TV sizing, no visible credits before answer, attribution after reveal.');
})().catch(e=>{console.error(e);process.exit(1);});
