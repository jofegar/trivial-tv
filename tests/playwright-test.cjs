const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const B=require('../board.js');
const KEY='trivial-tv-v2';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.addInitScript(()=>{try{localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false}));}catch(e){}});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR',String(e));});
 const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
 const set=async s=>{await page.evaluate(({k,s})=>localStorage.setItem(k,JSON.stringify(s)),{k:KEY,s});await page.reload();if(!await page.locator('#resume').count()){console.error('Resume missing',await page.evaluate(()=>({state:localStorage.getItem('trivial-tv-v2'),body:document.body.innerText.slice(0,400),profiles:typeof TriviaProfiles,boardView:typeof TriviaBoardView})));}await page.click('#resume');};
 const wait=async sel=>{await page.waitForSelector(sel);await page.waitForTimeout(70);};
 const correct=async()=>{await page.waitForSelector('[data-answer]');const s=await state();await page.click('[data-answer="'+s.question.a+'"]');};
 const wrong=async()=>{await page.waitForSelector('[data-answer]');const s=await state();await page.click('[data-answer="'+((s.question.a+1)%4)+'"]');};
 const seeded=async (base,mode,fn)=>{const s=JSON.parse(JSON.stringify(base));s.mode=mode;fn(s);await set(s);return s;};
 const landSeed=(s,id)=>{s.stage='choose';s.destinations=[{id,path:[]}];s.dice=1;};
 const qCount=()=>page.locator('.answer[data-answer]').count();
 await page.goto('file://'+path.resolve(__dirname,'../index.html'));await wait('[data-mode="classic"]');
 const count=await page.evaluate(()=>Object.values(TrivialTest.bank).reduce((a,b)=>a+b.length,0));assert.equal(await page.locator('#bankCount').textContent(),await page.evaluate(n=>n.toLocaleString('es-ES')+' preguntas',count));
 await page.screenshot({path:'/tmp/wii-menu.png'});await page.keyboard.press('Enter');await wait('#start');await page.keyboard.press('Enter');await wait('#roll');
 let base=await state();assert.equal(await page.locator('.node').count(),73);assert.equal(base.players[0].pos,72);
 assert(await page.locator('.wheel').evaluate(n=>n.getBoundingClientRect().width>=1250));await page.screenshot({path:'/tmp/wii-board.png'});await page.keyboard.press('Enter');await wait('[data-dest]');assert(await page.locator('[data-dest]').count()>0);await page.keyboard.press('Enter');await page.waitForSelector('.board-scene.is-moving');await page.waitForTimeout(200);assert(await page.locator('#board-camera').getAttribute('data-scale').then(x=>+x>1));await page.screenshot({path:'/tmp/wii-moving.png'});await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')).stage!=='moving');
 // First real roll from centre may land on HQ or a category, or on a bonus.
 assert((await state()).stage!=='choose');
 await seeded(base,'classic',s=>landSeed(s,0));await page.click('[data-dest="0"]');await wait('[data-answer]');assert.equal(await qCount(),4);await correct();await wait('#next');assert((await state()).players[0].pieces.includes(0));await page.click('#next');await wait('#roll');
 await seeded(base,'classic',s=>{s.players[0].pieces=[0,1,2,3,4,5];landSeed(s,72);});await page.click('[data-dest="72"]');await wait('[data-cat]');await page.click('[data-cat="1"]');await correct();await page.click('#next');await wait('#finish');assert.deepEqual((await state()).winners,[0]);
 console.log('OK clásico: mando, tablero, quesito, movimiento al centro, categoría elegida y victoria.');
 // Friends normal question: prediction + two category points.
 const reg=B.nodes.find(n=>n.type==='category'&&n.cat===1).id;
 await seeded(base,'friends',s=>landSeed(s,reg));await page.click('[data-dest="'+reg+'"]');await wait('[data-bet]');await page.click('[data-bet="yes"]');await wait('[data-answer]');await correct();await wait('#next');let x=await state();assert.equal(x.players[0].category[1],2);assert.equal(x.players[1].category[1],1);await page.click('#next');await wait('#roll');assert.equal((await state()).turn,1);
 // Claim a question after an incorrect answer
 await seeded(base,'friends',s=>landSeed(s,reg));await page.click('[data-dest="'+reg+'"]');await page.click('[data-bet="know"]');await wrong();await wait('#claim');await page.click('#claim');await correct();await page.click('#next');assert.equal((await state()).players[1].category[1],2);
 // Both players reach four points simultaneously; a duel assigns the wedge.
 await seeded(base,'friends',s=>{s.players[0].category[1]=2;s.players[1].category[1]=3;landSeed(s,reg);});await page.click('[data-dest="'+reg+'"]');await page.click('[data-bet="yes"]');await correct();await page.click('#next');await wait('[data-answer]');assert.equal((await state()).context.kind,'duel');await wrong();await wait('#next');assert.equal((await state()).owned[1],1);
 // All-or-nothing bonus
 await seeded(base,'friends',s=>{s.stage='bonus';s.event='all';});await page.click('#bonus');await page.click('[data-cat="2"]');await correct();await wait('#next');assert.equal((await state()).owned[2],0);
 // Steal via duel
 await seeded(base,'friends',s=>{s.stage='bonus';s.event='duel';s.owned[3]=1;s.players[1].pieces=[3];});await page.click('#bonus');await page.click('[data-duel="3"]');await correct();await page.click('#next');await wrong();assert.equal((await state()).owned[3],0);
 // Teleport any normal spot, choose category then cell
 await seeded(base,'friends',s=>{s.stage='bonus';s.event='teleport';});await page.click('#bonus');await page.click('[data-tele-cat="1"]');await page.click('[data-tele="'+reg+'"]');await wait('[data-bet]');assert.equal((await state()).shared,reg);
 // Double-trouble bonus
 await seeded(base,'friends',s=>{s.stage='bonus';s.event='double';});await page.click('#bonus');await page.click('[data-cat="4"]');await page.click('[data-bet="yes"]');await correct();assert.equal((await state()).players[0].category[4],4);assert.equal((await state()).players[1].category[4],2);
 // Double predictions
 await seeded(base,'friends',s=>{s.stage='bonus';s.event='doublebets';});await page.click('#bonus');await page.click('[data-cat="5"]');await page.click('[data-bet="no"]');await wrong();assert.equal((await state()).players[1].category[5],2);
 // Bomb passes from the first player; on failure points go to zero.
 await seeded(base,'friends',s=>{s.stage='bonus';s.event='bomb';s.players[1].category=[3,3,3,3,3,3];});await page.click('#bonus');await correct();await page.click('#next');let bomb=await state();assert.equal(bomb.context.respondent,1);await wrong();assert.equal((await state()).players[1].category[bomb.question.cat],0);
 // Final: answer same question; losing with zero hearts eliminates.
 await seeded(base,'friends',s=>{s.stage='survival-intro';s.endgame={order:[0,1],at:0};s.players[0].lives=1;s.players[1].lives=0;s.owned=[0,0,0,0,0,1];});await page.click('#survive');const first=(await state()).question.id;await correct();assert.equal((await state()).question.id,first);await wrong();await page.click('#next');await wait('#finish');assert.deepEqual((await state()).winners,[0]);
 console.log('OK amigos: predicciones, reclamación, desempate, seis bonus y supervivencia.');
 // Clear the board: score, multiplier, spent cell, final scoring.
 await seeded(base,'clear',s=>{s.players=s.players.slice(0,1);landSeed(s,reg);});await page.click('[data-dest="'+reg+'"]');await correct();x=await state();assert.equal(x.visited[reg],1);assert.equal(x.multipliers[1],2);assert.equal(x.players[0].score,200);
 await seeded(base,'clear',s=>{s.players=s.players.slice(0,1);s.players[0].pieces=[0,1,2,3,4,5];landSeed(s,72);});await page.click('[data-dest="72"]');await page.click('[data-cat="0"]');await correct();await page.click('#next');await wait('#finish');x=await state();assert.equal(x.players[0].score,6000);
 console.log('OK solo: casilla despejada, multiplicador y puntuación central.');
 // Check map visualization via saved question on a normal question screen.
 const visual=await page.evaluate(()=>window.TRIVIA_BANK.geo.find(q=>q.topic==='mapa'));
 await seeded(base,'classic',s=>{s.stage='question';s.context={kind:'normal',active:0,respondent:0,time:0,cat:0,responses:{}};s.question={...visual,cat:0};});await wait('.visual-map svg');assert.equal(await page.locator('.map-target').count(),1);assert.equal(await qCount(),4);await page.screenshot({path:'/tmp/wii-map.png'});
 // Complete quick mode and confirm non-repetition.
 await page.click('#homeButton');await page.click('[data-mode="quick"]');await page.click('[data-setting="count"][data-value="1"]');await page.click('#start');const used=new Set();
 for(let i=0;i<12;i++){const s=await state();assert(!used.has(s.question.id));used.add(s.question.id);await correct();await page.click('#next');}
 await wait('#finish');assert.equal((await state()).players[0].score,12);
 await page.click('#finish');await page.click('[data-mode="quick"]');await page.click('[data-setting="seconds"][data-value="20"]');await page.click('#start');await page.click('#homeButton');assert.equal((await state()).deadline,0);await page.click('#resume');assert((await state()).deadline>Date.now());
 await page.setViewportSize({width:390,height:844});await page.click('#homeButton');await page.screenshot({path:'/tmp/wii-mobile.png'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 assert.deepEqual(errors,[]);
 console.log('OK: mapas, 4 opciones, rápida completa, pausa/reanudación, móvil sin desbordamiento, cero errores JS.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
