const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const q=require('../data/questions.json').geo.find(q=>q.visual&&q.visual.code==='BTN');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:720},userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0)'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false})));
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));await page.click('[data-mode="quick"]');await page.click('[data-setting="seconds"][data-value="60"]');await page.click('#start');await page.waitForSelector('#answer0');
 const orig=await state();
 orig.question={...q,cat:0};orig.stage='question';orig.context={kind:'quick',cat:0,active:0,respondent:0,time:60,responses:{},claims:[],bets:{}};orig.deadline=0;orig.remaining=58000;
 await page.evaluate(s=>localStorage.setItem('trivial-tv-v2',JSON.stringify(s)),orig);await page.reload();await page.click('#resume');await page.waitForSelector('.map-zoom-trigger');
 for(const [w,h] of [[1920,1080],[1280,720],[390,844]]){
  await page.setViewportSize({width:w,height:h});
  const normal=page.locator('#app .map-zoom-trigger');
  const before=await normal.locator('.map-primary').boundingBox();
  const old=await state();await normal.focus();await page.keyboard.press('Enter');await page.waitForSelector('#mapZoomOverlay');
  const big=await page.locator('#mapZoomOverlay .map-primary').boundingBox();
  assert(big&&big.x>=-1&&big.y>=-1&&big.x+big.width<=w+1&&big.y+big.height<=h+1,'full map fits: '+JSON.stringify(big));
  assert(big.width>before.width,'enlarged map width');if(w>=1280)assert(big.height>before.height*1.35,'TV map must grow by 35%');
  const paused=await state();assert.equal(paused.deadline,0);assert(paused.remaining>0&&paused.remaining<=old.deadline-Date.now()+500);
  await page.waitForTimeout(600);assert.equal((await state()).remaining,paused.remaining);
  assert.equal(await page.locator('#mapZoomOverlay .map-target').count(),1);assert(!(await page.locator('#mapZoomOverlay').innerText()).includes(q.o[q.a]));
  await page.screenshot({path:'/tmp/trivial46-map-expanded-'+w+'.png'});
  if(w===1280)await page.keyboard.press('Escape');else await page.keyboard.press('Enter');
  assert.equal(await page.locator('#mapZoomOverlay').count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('map-zoom-trigger')),true);
  assert(Math.abs((await state()).deadline-Date.now()-paused.remaining)<700,'resume timer');
 }
 await page.click('#answer'+orig.question.a);await page.waitForSelector('#next');await page.locator('#app .map-zoom-trigger').click();await page.waitForSelector('#mapZoomOverlay');await page.click('#mapZoomClose');assert.equal((await state()).stage,'feedback');
 assert.deepEqual(errors,[]);await browser.close();console.log('OK: map zoom by click/OK, normal view restored by OK/Back, timer paused, no answer leak; 1080p, 720p and phone.');
})().catch(err=>{console.error(err);process.exit(1)});
