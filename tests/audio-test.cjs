const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[],ranges=[];page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(/pack-\d+\.mp3/.test(r.url()))ranges.push(r.headers().range||'');});
 page.on('console',m=>{if(m.type()==='error')console.log('browser:',m.text().slice(0,200));});
 await page.addInitScript(()=>{try{localStorage.removeItem('trivial-tv-settings-audio-v1');if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});Math.random=()=>0;}catch(e){}});
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await page.click('[data-mode="quick"]');await page.click('[data-setting="count"][data-value="1"]');await page.click('[data-setting="seconds"][data-value="20"]');await page.click('#start');
 await page.waitForSelector('#repeatVoice');
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 let s=await state();
 assert.equal(s.deadline,0,'El tiempo debe pausarse durante la narración');
 const spoken=await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));return window.GameAudio.formatQuestion(s.question);});
 assert(spoken.includes('A. ')&&spoken.includes('D. '));
 // Actual self-hosted neural MP3 playback in an environment without a Spanish system voice.
 await page.waitForFunction(()=>window.GameAudio.diagnostics().cache&&document.getElementById('narrationAudio').duration>0&&!document.getElementById('narrationAudio').paused,{},{timeout:28000});
 const d=await page.evaluate(async()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));let i=await fetch('audio/voice/index.json?v=neural1').then(r=>r.json());return {diag:GameAudio.diagnostics(),expected:[i.questions[s.question.q],...s.question.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],duration:document.getElementById('narrationAudio').duration,source:document.getElementById('narrationAudio').src.slice(0,24),volume:document.getElementById('backgroundMusic').volume,paused:document.getElementById('narrationAudio').paused};});
 console.log('Audio neuronal',JSON.stringify(d));assert(d.duration>2);assert(d.source.startsWith('blob:')||d.source.startsWith('data:audio/'));assert(d.diag.neuralReady);assert.equal(d.diag.engine,'neural');assert.deepEqual(d.diag.plan,d.expected,'La grabación debe respetar el orden barajado');assert(d.diag.musicPlaying);assert(Math.abs(d.diag.narrationRate-.84)<.001);assert.equal(await page.evaluate(()=>GameAudio.effect('dice')),false,'Efectos no deben solaparse con narración');assert(d.volume<.06);assert(!d.paused);assert(ranges.some(r=>r.startsWith('bytes=')));
 // Turning narration off must resume the countdown immediately.
 await page.click('#voiceToggle');s=await state();assert(s.deadline>Date.now());assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));
 assert(await page.evaluate(()=>document.getElementById('backgroundMusic').volume>.1));
 // Repeat enables narration and uses a cached local render.
 const count=ranges.length;await page.click('#repeatVoice');await page.waitForFunction(()=>!document.getElementById('narrationAudio').paused);
 assert.equal((await state()).deadline,0);assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'true');assert.equal(ranges.length,count,'Repetir no debe descargar de nuevo la grabación');
 await page.click('#musicToggle');assert(await page.evaluate(()=>document.getElementById('backgroundMusic').paused));
 // Answering aborts current audio; the answer reveal remains intact.
 s=await state();await page.click('[data-answer="'+s.question.a+'"]');await page.waitForSelector('#next');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));assert.equal(await page.locator('.answer.correct').count(),1);
 assert.deepEqual(errors,[]);
 console.log('OK: voz neuronal española real, opciones en orden, música y reducción de volumen, silencio, caché de repetición y temporizador.');
 // A TV without a Blob URL implementation must still play the same MP3 through its data URL.
 const fallback=await browser.newPage({viewport:{width:1920,height:1080}});
 await fallback.addInitScript(()=>{localStorage.removeItem('trivial-tv-settings-audio-v1');if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});try{Object.defineProperty(URL,'createObjectURL',{value:undefined});}catch(e){}Math.random=()=>0;});
 await fallback.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await fallback.click('[data-mode="quick"]');await fallback.click('[data-setting="count"][data-value="1"]');await fallback.click('#start');
 await fallback.waitForFunction(()=>window.GameAudio.diagnostics().playback==='data'&&!document.getElementById('narrationAudio').paused&&document.getElementById('narrationAudio').duration>0,{},{timeout:28000});
 assert((await fallback.locator('#narrationAudio').getAttribute('src')).startsWith('data:audio/mpeg;base64,'));
 console.log('OK alternativa data URL con MP3 real en reproducción.');
 // If the network fails and the TV has no premium local voice, resume the game without robotic speech.
 const missing=await browser.newPage({viewport:{width:1920,height:1080}});
 await missing.addInitScript(()=>{localStorage.removeItem('trivial-tv-settings-audio-v1');if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});Math.random=()=>0;});
 await missing.route('**/audio/voice/index.json*',r=>r.abort());await missing.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await missing.click('[data-mode="quick"]');await missing.click('[data-setting="count"][data-value="1"]');await missing.click('[data-setting="seconds"][data-value="20"]');await missing.click('#start');
 await missing.waitForFunction(()=>document.getElementById('voiceStatus').textContent.includes('Voz natural no disponible')&&JSON.parse(localStorage.getItem('trivial-tv-v2')).deadline>Date.now());
 assert(await missing.evaluate(()=>!GameAudio.diagnostics().active&&document.getElementById('narrationAudio').paused&&document.getElementById('backgroundMusic').volume>.1));
 console.log('OK cuando falla la descarga no hay voz robótica y se reanuda el temporizador.');
 // Actual effects on the game entry page, independent from voice/music settings.
 const fx=await browser.newPage({viewport:{width:1920,height:1080}});
 await fx.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({music:true,voice:false})));
 await fx.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await fx.click('[data-mode="quick"]');
 assert.equal(await fx.evaluate(()=>GameAudio.effectsEnabled()),true,'Existing saved preferences default effects on');
 await fx.waitForFunction(()=>GameAudio.diagnostics().effectsDecoded===4);
 assert.equal(await fx.evaluate(()=>GameAudio.effect('dice')),true);
 await fx.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectKind==='dice');
 assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().effectEngine),'webaudio');
 assert.equal(await fx.evaluate(()=>GameAudio.effect('correct')),true);
 await fx.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectKind==='correct');
 await fx.click('#effectsToggle');
 assert.equal(await fx.evaluate(()=>GameAudio.effectsEnabled()),false);
 assert.equal(await fx.locator('#effectsToggle').getAttribute('aria-pressed'),'false');
 assert.equal(await fx.evaluate(()=>GameAudio.effect('incorrect')),false);
 assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().effectPlaying),false);
 assert.equal(await fx.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-settings-audio-v1')).effects),false);
 console.log('OK efectos MP3 reales predecodificados Web Audio, sustitución entre ellos, ajuste independiente y persistencia.');
 const oldTV=await browser.newPage({viewport:{width:1920,height:1080}});
 await oldTV.addInitScript(()=>{Object.defineProperty(window,'AudioContext',{value:undefined});Object.defineProperty(window,'webkitAudioContext',{value:undefined});localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({music:true,voice:false}));});
 await oldTV.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await oldTV.click('[data-mode="quick"]');
 assert.equal(await oldTV.evaluate(()=>GameAudio.effect('dice')),true);
 await oldTV.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectEngine==='htmlaudio');
 console.log('OK fallback real HTMLAudio sin Web Audio.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
