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
 const d=await page.evaluate(async()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));let i=await fetch('audio/voice/index.json?v=neural2').then(r=>r.json());return {diag:GameAudio.diagnostics(),expected:[i.questions[s.question.q],...s.question.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],duration:document.getElementById('narrationAudio').duration,source:document.getElementById('narrationAudio').src.slice(0,24),volume:document.getElementById('backgroundMusic').volume,paused:document.getElementById('narrationAudio').paused};});
 console.log('Audio neuronal',JSON.stringify(d));assert(d.duration>2);assert(d.source.startsWith('blob:')||d.source.startsWith('data:audio/'));assert(d.diag.neuralReady);assert.equal(d.diag.engine,'neural');assert.deepEqual(d.diag.plan,d.expected,'La grabación debe respetar el orden barajado');assert(d.diag.musicPlaying);assert(Math.abs(d.diag.narrationRate-.84)<.001);assert.equal(await page.evaluate(()=>GameAudio.effect('dice')),false,'Efectos no deben solaparse con narración');assert(d.volume<.06);assert(!d.paused);assert(ranges.some(r=>r.startsWith('bytes=')));
 // Turning narration off must resume the countdown immediately.
 await page.click('#settingsButton');await page.click('#voiceToggle');assert.equal((await state()).deadline,0,'Ajustes pausa la partida');await page.click('#closeSettings');s=await state();assert(s.deadline>Date.now());assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));
 assert(await page.evaluate(()=>document.getElementById('backgroundMusic').volume>.1));
 // Repeat enables narration and uses a cached local render.
 const count=ranges.length;await page.click('#repeatVoice');await page.waitForFunction(()=>!document.getElementById('narrationAudio').paused);
 assert.equal((await state()).deadline,0);assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'true');assert.equal(ranges.length,count,'Repetir no debe descargar de nuevo la grabación');
 await page.click('#settingsButton');await page.click('#musicToggle');await page.click('#closeSettings');assert(await page.evaluate(()=>document.getElementById('backgroundMusic').paused));
 // Answering aborts current audio; the answer reveal remains intact.
 s=await state();await page.click('[data-answer="'+s.question.a+'"]');await page.waitForSelector('#next');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));assert.equal(await page.locator('.answer.correct').count(),1);
 assert.deepEqual(errors,[]);
 console.log('OK: voz neuronal española real, opciones en orden, música y reducción de volumen, silencio, caché de repetición y temporizador.');
 // New facts use the same neural voice, including the newly appended packs.
 await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));s.stage='question';s.question=Object.assign({},TRIVIA_EXTRA.his[0],{cat:1});s.context={kind:'quick',cat:1,active:0,respondent:0,time:20,responses:{}};s.deadline=Date.now()+20000;delete s.remaining;localStorage.setItem('trivial-tv-v2',JSON.stringify(s));});await page.reload();await page.click('#resume');
 await page.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!document.getElementById('narrationAudio').paused&&document.getElementById('narrationAudio').duration>0,{},{timeout:28000});
 const extension=await page.evaluate(async()=>{const q=JSON.parse(localStorage.getItem('trivial-tv-v2')).question,i=await fetch('audio/voice/index.json?v=neural2').then(r=>r.json());return {id:q.id,plan:GameAudio.diagnostics().plan,expected:[i.questions[q.q],...q.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],pack:i.clips[i.questions[q.q]][0]};});
 assert(extension.id.startsWith('extra-his'));assert(extension.pack>=142);assert.deepEqual(extension.plan,extension.expected);console.log('OK voz neuronal en pregunta suplementaria, paquete '+extension.pack);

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
 await fx.waitForFunction(()=>GameAudio.diagnostics().effectsDecoded===11);
 // Simulate the end of each ~1 minute track; verify real playback/metadata of every new track.
 await fx.waitForFunction(()=>backgroundMusic.duration>40&&!backgroundMusic.paused);
 const played=[];
 for(let n=0;n<6;n++){
  const m=await fx.evaluate(()=>({track:GameAudio.diagnostics().musicTrack,changes:GameAudio.diagnostics().musicChanges,duration:backgroundMusic.duration,loop:backgroundMusic.loop}));
  assert(m.duration>=45&&m.duration<=75);assert.equal(m.loop,false);if(played.length)assert.notEqual(m.track,played[played.length-1]);played.push(m.track);
  await fx.evaluate(()=>{backgroundMusic.dispatchEvent(new Event('ended'));});
  await fx.waitForFunction(ch=>GameAudio.diagnostics().musicChanges>ch&&backgroundMusic.duration>40&&!backgroundMusic.paused,m.changes);
 }
 assert.equal(new Set(played.slice(0,4)).size,4);console.log('OK playlist real sin repeticiones inmediatas:',played.join(', '));
 const current=await fx.evaluate(()=>GameAudio.diagnostics().musicTrack);await fx.click('#settingsButton');await fx.click('#musicToggle');assert(await fx.evaluate(()=>backgroundMusic.paused));await fx.click('#musicToggle');await fx.waitForFunction(()=>!backgroundMusic.paused);assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().musicTrack),current);

 assert.equal(await fx.evaluate(()=>GameAudio.effect('dice')),true);
 await fx.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectKind==='dice');
 assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().effectEngine),'webaudio');
 for (const c of ['geo','his','art','sci','ent','dep']) {assert(await fx.evaluate(c=>GameAudio.celebrate(c),c));await fx.waitForFunction(c=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectKind==='wedge-'+c,c);}
 assert(await fx.evaluate(()=>GameAudio.celebrate(0)));
 const before=await fx.evaluate(()=>GameAudio.diagnostics().uiCount);
 await fx.hover('#musicToggle');assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().uiCount),before,'Hover no debe sonar');
 await fx.click('#musicToggle');assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().uiCount),before+1);
 assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().effectKind),'wedge-geo','Click de interfaz no debe interrumpir celebración');
 await fx.click('#musicToggle');
 assert.equal(await fx.evaluate(()=>GameAudio.effect('correct')),true);
 await fx.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectKind==='correct');
 await fx.click('#effectsToggle');
 assert.equal(await fx.evaluate(()=>GameAudio.effectsEnabled()),false);
 assert.equal(await fx.locator('#effectsToggle').getAttribute('aria-pressed'),'false');
 assert.equal(await fx.evaluate(()=>GameAudio.effect('incorrect')),false);
 assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().effectPlaying),false);
 assert.equal(await fx.evaluate(()=>GameAudio.celebrate('geo')),false);
 const mutedCount=await fx.evaluate(()=>GameAudio.diagnostics().uiCount);await fx.click('#musicToggle');assert.equal(await fx.evaluate(()=>GameAudio.diagnostics().uiCount),mutedCount);
 assert.equal(await fx.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-settings-audio-v1')).effects),false);
 console.log('OK seis fanfarrias originales, click sin hover ni interrupción, efectos MP3 predecodificados, mute y persistencia.');
 const oldTV=await browser.newPage({viewport:{width:1920,height:1080}});
 await oldTV.addInitScript(()=>{Object.defineProperty(window,'AudioContext',{value:undefined});Object.defineProperty(window,'webkitAudioContext',{value:undefined});localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({music:true,voice:false}));});
 await oldTV.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await oldTV.click('[data-mode="quick"]');
 assert.equal(await oldTV.evaluate(()=>GameAudio.effect('dice')),true);
 await oldTV.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectEngine==='htmlaudio');
 console.log('OK fallback real HTMLAudio sin Web Audio.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
