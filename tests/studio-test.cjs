const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const B=require('../board.js');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1920,height:1080}});
 const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{try{localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false}));}catch(e){}});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
 await page.click('[data-mode="classic"]');await page.click('[data-edit-name="0"]');await page.click('#nameClear');await page.click('[data-key="A"]');await page.click('#nameCase');for(const ch of ['L','E','X']) await page.click('[data-key="'+ch+'"]');await page.click('#nameSave');
 assert.equal(await page.locator('[data-player="0"]').inputValue(),'Alex');
 await page.fill('[data-player="1"]','Invitada');await page.reload();await page.click('[data-mode="classic"]');assert.equal(await page.locator('[data-player="0"]').inputValue(),'Alex');assert.equal(await page.locator('[data-player="1"]').inputValue(),'Invitada');
 await page.click('#start');await page.waitForSelector('#roll');assert.deepEqual((await state()).players.map(x=>x.name),['Alex','Invitada']);
 const wh=await page.locator('.wheel').evaluate(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height}));assert(wh.width>=1250&&wh.height>650);assert(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+4));
 assert.equal(await page.locator('.node').count(),73);await page.screenshot({path:'/tmp/trivial3-board.png'});
 await page.click('#zoomBoard');assert.match(await page.locator('#board-camera').getAttribute('transform'),/scale\(1\.380\)/);await page.click('#zoomBoard');assert.match(await page.locator('#board-camera').getAttribute('transform'),/scale\(1\.000\)/);
 await page.evaluate(()=>{const original=Math.random;Math.random=()=>.95;setTimeout(()=>{Math.random=original;},800);});await page.click('#roll');await page.waitForSelector('.dice-rolling');assert.equal((await state()).stage,'rolling');await page.waitForSelector('[data-dest]');let chosen=await page.locator('[data-dest]').first().getAttribute('data-dest');let route=(await state()).destinations.find(d=>d.id===+chosen);assert.equal(route.path[0],B.center);assert.equal(route.path.at(-1),+chosen);await page.locator('[data-dest]').first().focus();assert((await page.locator('#board-route-preview').getAttribute('d')).includes('L'));
 await page.locator('[data-dest]').first().click();await page.waitForSelector('.board-scene.is-moving');await page.waitForTimeout(125);assert.equal((await state()).stage,'moving');assert(await page.locator('.board-token.active-token').getAttribute('transform'));await page.click('#homeButton');assert.equal((await state()).stage,'moving');await page.reload();await page.click('#resume');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')).stage!=='moving');let final=await state();assert.equal(final.players[0].pos,+chosen);assert.equal(final.pendingMove,undefined);
 // Persistence of setup after starting and restarting, and mobile board.
 await page.click('#homeButton');await page.click('[data-mode="classic"]');assert.equal(await page.locator('[data-player="0"]').inputValue(),'Alex');await page.click('[data-setting="count"][data-value="6"]');await page.click('#start');await page.waitForSelector('#roll');assert.equal(await page.locator('.studio-score .player').count(),6);await page.screenshot({path:'/tmp/trivial3-six.png'});assert(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+4));
 await page.setViewportSize({width:1280,height:720});assert(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+4));await page.screenshot({path:'/tmp/trivial3-720.png'});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/trivial3-phone.png'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await page.click('#homeButton');await page.click('[data-mode="classic"]');await page.click('[data-edit-name="0"]');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));await page.screenshot({path:'/tmp/trivial3-keyboard.png'});
 assert.deepEqual(errors,[]);await browser.close();console.log('OK: tablero panorámico, 73 casillas, dado animado, zoom, ruta, ficha animada, reanudación a mitad del movimiento, nombres vía mando, persistencia, seis jugadores y móvil.');
})().catch(err=>{console.error(err);process.exit(1);});
