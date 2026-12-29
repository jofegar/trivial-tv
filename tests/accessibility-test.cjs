const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:true})));
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
 await page.click('[data-mode="quick"]');await page.click('#start');await page.waitForSelector('[data-answer]');
 const base=await state();
 const all=await page.evaluate(()=>Object.values(TRIVIA_BANK).flat());
 const longest=all.reduce((a,b)=>Math.max(...b.o.map(x=>x.length))>Math.max(...a.o.map(x=>x.length))?b:a);
 const longPrompt=all.reduce((a,b)=>b.q.length>a.q.length?b:a);
 const map=all.find(q=>q.topic==='mapa');
 async function seed(q,kind='quick'){
   const s=JSON.parse(JSON.stringify(base));s.stage='question';s.mode=kind==='survival'?'friends':'quick';
   s.question={...q,cat:0};s.context={kind,cat:0,active:0,respondent:0,time:0,claims:[],bets:{},responses:{}};
   if(kind==='survival'){s.endgame={order:[0,1],at:0};s.players[0].lives=1;s.players[1].lives=1;}
   await page.evaluate(s=>localStorage.setItem('trivial-tv-v2',JSON.stringify(s)),s);await page.reload();await page.click('#resume');await page.waitForSelector('#answer0');
 }
 async function sizeCheck(w,h){
   await page.setViewportSize({width:w,height:h});
   await page.waitForTimeout(70);
   const report=await page.evaluate(()=>({font:parseFloat(getComputedStyle(document.querySelector('#answer0')).fontSize),height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,buttons:[...document.querySelectorAll('.answer')].map(e=>({bottom:e.getBoundingClientRect().bottom,right:e.getBoundingClientRect().right,height:e.clientHeight,scroll:e.scrollHeight}))}));
   assert(report.font>=(w===1920?38:w===1280?25:18),JSON.stringify(report));assert(report.width<=w+1,JSON.stringify(report));
   assert(report.buttons.every(b=>b.right<=w&&b.height>=b.scroll-2),JSON.stringify(report));
   if(w>=1280)assert(report.buttons.every(b=>b.bottom<=h),JSON.stringify(report));
   console.log('Readability',w,h,report.font,report.height);
 }
 for(const q of [longest,longPrompt,map]){
  await seed(q);await sizeCheck(1920,1080);await sizeCheck(1280,720);
  if(q===longest)await page.screenshot({path:'/tmp/trivial32-large-720.png'});
  await page.setViewportSize({width:1920,height:1080});if(q===longPrompt)await page.screenshot({path:'/tmp/trivial32-large-1080.png'});
  await sizeCheck(390,844);
 }
 await page.setViewportSize({width:1920,height:1080});await seed(longest);
 let n=await page.evaluate(()=>GameAudio.diagnostics().effectCount);await page.click('#answer'+longest.a);assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectCount),n+1);assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectKind),'correct');
 await page.click('#next');await page.waitForSelector('#answer0');const q=(await state()).question; n=await page.evaluate(()=>GameAudio.diagnostics().effectCount);await page.click('#answer'+((q.a+1)%4));assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectCount),n+1);assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectKind),'incorrect');
 await seed(longest,'survival');n=await page.evaluate(()=>GameAudio.diagnostics().effectCount);await page.click('#answer'+longest.a);assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectCount),n,'do not leak correctness before other players answer');await page.click('#answer'+((longest.a+1)%4));assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectCount),n+1);
 assert.deepEqual(errors,[]);await browser.close();console.log('OK: font sizing, extreme prompts/answers, maps, feedback sounds and no survival spoilers.');
})().catch(e=>{console.error(e);process.exit(1);});
