const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const previous=process.env.PREVIOUS_BUILD_DIR;
assert(previous,'Set PREVIOUS_BUILD_DIR to a checkout of the published previous version');
const current=path.resolve(__dirname,'..'),origin='http://trivial-upgrade.test';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1280,height:720},userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0)'});
 const page=await ctx.newPage();let root=path.resolve(previous),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route(origin+'/**',async route=>{
  const relative=new URL(route.request().url()).pathname.slice(1)||'index.html',file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
  await route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream',headers:{'cache-control':'no-store'}});
 });
 await page.addInitScript(()=>{Math.random=()=>.95;localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false}));});
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 const history=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-question-history-v1')));
 await page.goto(origin+'/index.html?v=4.4');await page.click('[data-mode="classic"]');await page.click('[data-setting="seconds"][data-value="60"]');await page.click('#start');
 await page.click('#roll');await page.waitForSelector('[data-dest]');await page.locator('[data-dest="0"]').click();await page.click('#skipMove');await page.waitForSelector('#answer0');
 let s=await stored();const first=s.question.id;await page.click('#answer'+s.question.a);await page.waitForSelector('#next');
 const answered=await stored();assert(answered.players[0].pieces.length>0,'quesito awarded before upgrade');assert(answered.players[0].score>0);
 await page.click('#next');await page.waitForSelector('#roll');await page.click('#roll');await page.waitForSelector('[data-dest]');await page.locator('[data-dest]').first().click();await page.click('#skipMove');await page.waitForFunction(()=>['question','category','roll'].includes(JSON.parse(localStorage.getItem('trivial-tv-v2')).stage));
 s=await stored();if(s.stage==='category'){await page.locator('[data-cat="0"]').click();}else if(s.stage==='roll'){await page.click('#roll');await page.waitForSelector('[data-dest]');await page.locator('[data-dest]').first().click();await page.click('#skipMove');if((await stored()).stage==='category')await page.locator('[data-cat="0"]').click();}
 await page.waitForSelector('#answer0');await page.waitForTimeout(650);await page.click('#homeButton');
 const paused=await stored();assert.equal(paused.stage,'question');assert.equal(paused.deadline,0);assert(paused.remaining>50000);assert(paused.question.id!==first);
 const h=await history();assert(Object.values(h.used).flat().includes(first));
 root=current;await page.goto(origin+'/index.html?v=4.6');await page.click('#resume');await page.waitForSelector('#answer0');
 const after=await stored();assert.deepEqual(after.question,paused.question);assert.equal(after.turn,paused.turn);assert.deepEqual(after.players,paused.players);assert(Math.abs(after.deadline-Date.now()-paused.remaining)<1500,'remaining time preserved');
 assert(Object.values((await history()).used).flat().includes(first));assert.deepEqual(errors,[]);await browser.close();
 console.log('OK: same origin v4.4 → v4.6, active timed question and alternatives, previous answer, score, quesitos, turn and time preserved.');
})().catch(err=>{console.error(err);process.exit(1)});
