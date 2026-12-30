const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const url=process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const tv=await browser.newPage({viewport:{width:1280,height:720},userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 5.5) AppleWebKit/537.36 SamsungBrowser/3.0 TV Safari/537.36'}),errors=[];
 tv.on('pageerror',e=>errors.push(String(e)));
 await tv.addInitScript(()=>{localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false}));Math.random=()=>.95;window.rafCount=0;const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{if(String(new Error().stack).indexOf("board-view.js")>=0)window.rafCount++;return r(fn);};});
 await tv.goto(url);await tv.click('[data-mode="classic"]');await tv.click('#start');await tv.waitForSelector('#roll');
 assert(await tv.evaluate(()=>document.body.classList.contains('tv-lite')));
 assert.equal(await tv.locator('#motionAuto').getAttribute('aria-pressed'),'true');
 await tv.evaluate(()=>{window.stepCount=0;const a=GameAudio.effect;GameAudio.effect=function(k){if(k==='step')stepCount++;return a.apply(this,arguments);};rafCount=0;});
 await tv.click('#roll');await tv.waitForSelector('[data-dest]');const id=+(await tv.locator('[data-dest]').first().getAttribute('data-dest')),route=await tv.evaluate(id=>JSON.parse(localStorage.getItem('trivial-tv-v2')).destinations.find(d=>d.id===id),id);
 await tv.locator('[data-dest]').first().click();await tv.waitForSelector('.board-scene.is-moving');
 await tv.waitForFunction(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')).stage!=='moving');
 assert.equal(await tv.evaluate(()=>stepCount),route.path.length-1);assert.equal(await tv.evaluate(()=>rafCount),0,'TV reduced motion should use timers, not frame loops');
 await tv.click('#settingsButton');await tv.click('#motionSmooth');await tv.click('#closeSettings');assert(!await tv.evaluate(()=>document.body.classList.contains('tv-lite')));
 await tv.click('#settingsButton');await tv.click('#motionAuto');await tv.click('#closeSettings');assert(await tv.evaluate(()=>document.body.classList.contains('tv-lite')));
 await tv.reload();assert.equal(await tv.locator('#motionAuto').getAttribute('aria-pressed'),'true');assert(await tv.evaluate(()=>document.body.classList.contains('tv-lite')));
 assert.deepEqual(errors,[]);
 // Simulate a slow browser not reporting a TV user agent; automatic mode
 // should detect a sustained frame delay and switch to lightweight motion.
 const slow=await browser.newPage({viewport:{width:1280,height:720}});await slow.addInitScript(()=>{localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false}));Math.random=()=>.95;window.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),110);window.cancelAnimationFrame=clearTimeout;});
 await slow.goto(url);await slow.click('[data-mode="classic"]');await slow.click('#start');await slow.click('#roll');await slow.waitForSelector('[data-dest]');
 assert(!await slow.evaluate(()=>document.body.classList.contains('tv-lite')));
 await slow.locator('[data-dest]').first().click();await slow.waitForFunction(()=>document.body.classList.contains('tv-lite'),{},{timeout:10000});
 await slow.waitForFunction(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')).stage!=='moving');
 await browser.close();console.log('OK: Samsung auto mode, exact per-tile sounds with zero animation frames, persisted settings, adaptive slow frame fallback.');
})().catch(e=>{console.error(e);process.exit(1);});
