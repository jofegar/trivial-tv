const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')console.log('browser:',m.text().slice(0,200));});
 await page.addInitScript(()=>{try{localStorage.removeItem('trivial-tv-settings-audio-v1');if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});}catch(e){}});
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await page.click('[data-mode="quick"]');await page.click('[data-setting="count"][data-value="1"]');await page.click('[data-setting="seconds"][data-value="20"]');await page.click('#start');
 await page.waitForSelector('#repeatVoice');
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 let s=await state();
 assert.equal(s.deadline,0,'El tiempo debe pausarse durante la narración');
 const spoken=await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));return window.GameAudio.formatQuestion(s.question);});
 assert(spoken.includes('A. ')&&spoken.includes('D. '));
 // Force the actual fallback: verify local WAV generation and playback, not merely a mock.
 await page.waitForFunction(()=>window.GameAudio.diagnostics().cache&&document.getElementById('narrationAudio').duration>0,{},{timeout:25000});
 const d=await page.evaluate(()=>({diag:GameAudio.diagnostics(),duration:document.getElementById('narrationAudio').duration,source:document.getElementById('narrationAudio').src.slice(0,24),volume:document.getElementById('backgroundMusic').volume,paused:document.getElementById('narrationAudio').paused}));
 console.log('Audio local',JSON.stringify(d));assert(d.duration>2);assert(d.source.startsWith('data:audio/'));assert(d.diag.offlineReady);assert(d.diag.musicPlaying);assert(d.volume<.06);assert(!d.paused);
 // Turning narration off must resume the countdown immediately.
 await page.click('#voiceToggle');s=await state();assert(s.deadline>Date.now());assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));
 assert(await page.evaluate(()=>document.getElementById('backgroundMusic').volume>.1));
 // Repeat enables narration and uses a cached local render.
 await page.click('#repeatVoice');await page.waitForFunction(()=>!document.getElementById('narrationAudio').paused);
 assert.equal((await state()).deadline,0);assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'true');
 await page.click('#musicToggle');assert(await page.evaluate(()=>document.getElementById('backgroundMusic').paused));
 // Answering aborts current audio; the answer reveal remains intact.
 s=await state();await page.click('[data-answer="'+s.question.a+'"]');await page.waitForSelector('#next');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));assert.equal(await page.locator('.answer.correct').count(),1);
 assert.deepEqual(errors,[]);
 console.log('OK: narración española local real, opciones en orden, música y reducción de volumen, silencio, repetición y temporizador.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
