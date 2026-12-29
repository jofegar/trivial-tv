const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:true})));
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR',String(e))});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
 await page.click('[data-mode="classic"]');await page.click('[data-setting="count"][data-value="6"]');await page.click('#start');await page.waitForSelector('#roll');
 const base=await state(),cats=['geo','his','art','sci','ent','dep'];
 const questions=await page.evaluate(()=>Object.keys(TrivialTest.bank).map(k=>TrivialTest.bank[k].find(q=>!q.visual)));
 async function seed(s){await page.evaluate(s=>localStorage.setItem('trivial-tv-v2',JSON.stringify(s)),s);await page.reload();if(!await page.locator('#resume').count())console.error('resume missing',await page.evaluate(()=>({body:document.body.innerText.slice(0,400),saved:!!localStorage.getItem('trivial-tv-v2'),variety:typeof TriviaVariety,bank:typeof TrivialTest})));await page.click('#resume');}
 for(let k=0;k<6;k++){
  const s=JSON.parse(JSON.stringify(base));s.stage='question';s.question={...questions[k],cat:k};s.context={kind:'normal',active:0,respondent:0,time:0,cat:k,hub:true,responses:{}};s.players[0].pieces=[(k+1)%6];await seed(s);
  await page.click('#answer'+s.question.a);await page.waitForSelector('.wedge-celebration.theme-'+cats[k]);assert.match(await page.locator('.celebration-player').innerText(),/2 \/ 6/);assert.equal((await state()).feedback.award.cat,k);assert((await state()).players[0].pieces.includes(k));assert.equal(await page.evaluate(()=>GameAudio.diagnostics().effectKind),'wedge-'+cats[k]);if(k===2){await page.waitForTimeout(500);await page.screenshot({path:'/tmp/trivial33-celebration.png'});}
  await page.click('#next');await page.waitForSelector('#roll');assert.equal(await page.locator('.wedge-celebration').count(),0);
 }
 // The sixth distinct wedge celebrates a complete cheese, not a repeat.
 const full=JSON.parse(JSON.stringify(base));full.stage='question';full.question={...questions[5],cat:5};full.context={kind:'normal',active:0,respondent:0,time:0,cat:5,hub:true,responses:{}};full.players[0].pieces=[0,1,2,3,4];await seed(full);await page.click('#answer'+full.question.a);await page.waitForSelector('.wedge-celebration.theme-dep');assert.match(await page.locator('.celebration-title').innerText(),/QUESO COMPLETO/);assert.equal((await state()).players[0].pieces.length,6);
 full.players[0].pieces=[0,1,2,3,4,5];await seed(full);await page.click('#answer'+full.question.a);assert.equal(await page.locator('.wedge-celebration').count(),0);assert.equal((await state()).feedback.award,null);
 // Friends duel awarded to the actual winner, not the player who answered incorrectly.
 const duel=JSON.parse(JSON.stringify(base));duel.mode='friends';duel.stage='question';duel.question={...questions[3],cat:3};duel.context={kind:'duel',active:0,respondent:0,time:0,cat:3,responses:{}};duel.duel={ids:[0,1],cat:3,active:0,at:0,kind:'steal',original:0};duel.owned[3]=0;duel.players[0].pieces=[3];await seed(duel);await page.click('#answer'+((duel.question.a+1)%4));await page.waitForSelector('.wedge-celebration.theme-sci');assert.deepEqual((await state()).feedback.award,{player:1,cat:3});assert.match(await page.locator('.celebration-player').innerText(),/Jugador 2/);assert.equal((await state()).players[0].pieces.length,0);
 // Reload feedback: no repeated fanfare/award; marker states remain correct.
 await page.reload();await page.click('#resume');assert.equal(await page.locator('.wedge-celebration').count(),0);assert.equal((await state()).players[1].pieces.length,1);
 const score=JSON.parse(JSON.stringify(base));score.players.forEach((p,i)=>{p.pieces=Array.from({length:i},(_,k)=>k);p.score=i*3;});await seed(score);assert.equal(await page.locator('.studio-score .wedge.won').count(),15);assert.equal(await page.locator('.studio-score .wedge.missing').count(),21);
 for(const [w,h] of [[1920,1080],[1280,720],[390,844]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(100);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(w>=1280){assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+4));assert(await page.evaluate(()=>{const a=document.querySelector('.studio-controls').getBoundingClientRect(),b=document.querySelector('.board-panel').getBoundingClientRect(),c=document.querySelector('.large-wedges').getBoundingClientRect();return a.right<=b.left&&c.right<=a.right+1;}),'sidebar overlaps board');}await page.screenshot({path:'/tmp/trivial33-score-'+w+'.png'});}
 assert.deepEqual(errors,[]);await browser.close();console.log('OK: six category animations/fanfares, stolen wedge credited correctly, no replay, six-player legibility.');
})().catch(e=>{console.error(e);process.exit(1);});
