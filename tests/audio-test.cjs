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
 const d=await page.evaluate(async()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));let i=await fetch('audio/voice/index.json?v=neural7').then(r=>r.json());return {diag:GameAudio.diagnostics(),expected:[i.questions[s.question.q],...s.question.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],duration:document.getElementById('narrationAudio').duration,source:document.getElementById('narrationAudio').src.slice(0,24),volume:document.getElementById('backgroundMusic').volume,paused:document.getElementById('narrationAudio').paused};});
 console.log('Audio neuronal',JSON.stringify(d));assert(d.duration>2);assert(d.source.startsWith('blob:')||d.source.startsWith('data:audio/'));assert(d.diag.neuralReady);assert.equal(d.diag.engine,'neural');assert.deepEqual(d.diag.plan,d.expected,'La grabación debe respetar el orden barajado');assert(d.diag.musicPlaying);assert(Math.abs(d.diag.narrationRate-.84)<.001);assert.equal(await page.evaluate(()=>GameAudio.effect('dice')),false,'Efectos no deben solaparse con narración');assert(d.volume<.06);assert(!d.paused);assert(ranges.some(r=>r.startsWith('bytes=')));
 // Turning narration off must resume the countdown immediately.
 await page.click('#settingsButton');await page.evaluate(()=>document.getElementById('voiceToggle').click());assert.equal((await state()).deadline,0,'Ajustes pausa la partida');await page.click('#closeSettings');s=await state();assert(s.deadline>Date.now());assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'false');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));
 assert(await page.evaluate(()=>document.getElementById('backgroundMusic').volume>.1));
 // Repeat enables narration and uses a cached local render.
 const count=ranges.length;await page.click('#repeatVoice');await page.waitForFunction(()=>!document.getElementById('narrationAudio').paused);
 assert.equal((await state()).deadline,0);assert.equal(await page.locator('#voiceToggle').getAttribute('aria-pressed'),'true');assert.equal(ranges.length,count,'Repetir no debe descargar de nuevo la grabación');
 await page.click('#settingsButton');await page.evaluate(()=>document.getElementById('musicToggle').click());await page.click('#closeSettings');assert(await page.evaluate(()=>document.getElementById('backgroundMusic').paused));
 // Answering aborts current audio; the answer reveal remains intact.
 s=await state();await page.click('[data-answer="'+s.question.a+'"]');await page.waitForSelector('#next');assert(await page.evaluate(()=>document.getElementById('narrationAudio').paused));assert.equal(await page.locator('.answer.correct').count(),1);
 assert.deepEqual(errors,[]);
 console.log('OK: voz neuronal española real, opciones en orden, música y reducción de volumen, silencio, caché de repetición y temporizador.');
 // New facts use the same neural voice, including the newly appended packs.
 await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('trivial-tv-v2'));s.stage='question';s.question=Object.assign({},TRIVIA_EXTRA.his[0],{cat:1});s.context={kind:'quick',cat:1,active:0,respondent:0,time:20,responses:{}};s.deadline=Date.now()+20000;delete s.remaining;localStorage.setItem('trivial-tv-v2',JSON.stringify(s));});await page.reload();await page.click('#resume');
 await page.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!document.getElementById('narrationAudio').paused&&document.getElementById('narrationAudio').duration>0,{},{timeout:28000});
 const extension=await page.evaluate(async()=>{const q=JSON.parse(localStorage.getItem('trivial-tv-v2')).question,i=await fetch('audio/voice/index.json?v=neural7').then(r=>r.json());return {id:q.id,plan:GameAudio.diagnostics().plan,expected:[i.questions[q.q],...q.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],pack:i.clips[i.questions[q.q]][0]};});
 assert(extension.id.startsWith('extra-his'));assert(extension.pack>=142);assert.deepEqual(extension.plan,extension.expected);console.log('OK voz neuronal en pregunta suplementaria, paquete '+extension.pack);
 // A new conceptual science question must use the freshly appended family of clips.
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trivial-tv-v2'));s.stage='question';s.question=Object.assign({},TRIVIA_EXTRA.sci.find(q=>q.id.startsWith('extra-sci-v34-')),{cat:3});s.context={kind:'quick',cat:3,active:0,respondent:0,time:20,responses:{}};s.deadline=Date.now()+20000;delete s.remaining;localStorage.setItem('trivial-tv-v2',JSON.stringify(s));});await page.reload();await page.click('#resume');await page.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.duration>2);
 const science=await page.evaluate(async()=>{const q=JSON.parse(localStorage.getItem('trivial-tv-v2')).question,i=await fetch('audio/voice/index.json?v=neural7').then(r=>r.json());return {id:q.id,plan:GameAudio.diagnostics().plan,expected:[i.questions[q.q],...q.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],pack:i.clips[i.questions[q.q]][0]};});assert(science.id.startsWith('extra-sci-v34-'));assert(science.pack>=151);assert.deepEqual(science.plan,science.expected);console.log('OK voz neuronal del nuevo banco de ciencia, paquete '+science.pack);
 // Verify freshly appended sport clips with their actual answer order.
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trivial-tv-v2'));s.stage='question';s.question=Object.assign({},TRIVIA_EXTRA.dep[15],{cat:5});s.context={kind:'quick',cat:5,active:0,respondent:0,time:20,responses:{}};s.deadline=Date.now()+20000;delete s.remaining;localStorage.setItem('trivial-tv-v2',JSON.stringify(s));});await page.reload();await page.click('#resume');await page.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.duration>2);
 const sport=await page.evaluate(async()=>{const q=JSON.parse(localStorage.getItem('trivial-tv-v2')).question,i=await fetch('audio/voice/index.json?v=neural7').then(r=>r.json());return {id:q.id,plan:GameAudio.diagnostics().plan,expected:[i.questions[q.q],...q.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],pack:i.clips[i.questions[q.q]][0]};});assert(sport.id.startsWith('extra-dep-'));assert(sport.pack>=164);assert.deepEqual(sport.plan,sport.expected);console.log('OK voz neuronal del nuevo banco de deportes, paquete '+sport.pack);
 // The latest expansion is appended after the previously published packs.
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trivial-tv-v2'));s.stage='question';s.question=Object.assign({},TRIVIA_EXTRA.sci[TRIVIA_EXTRA.sci.length-1],{cat:3});s.context={kind:'quick',cat:3,active:0,respondent:0,time:20,responses:{}};s.deadline=Date.now()+20000;delete s.remaining;localStorage.setItem('trivial-tv-v2',JSON.stringify(s));});await page.reload();await page.click('#resume');await page.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.duration>2);
 const newest=await page.evaluate(async()=>{const q=JSON.parse(localStorage.getItem('trivial-tv-v2')).question,i=await fetch('audio/voice/index.json?v=neural7').then(r=>r.json());return {id:q.id,plan:GameAudio.diagnostics().plan,expected:[i.questions[q.q],...q.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],pack:i.clips[i.questions[q.q]][0]};});assert(newest.pack>=210);assert.deepEqual(newest.plan,newest.expected);console.log('OK voz neuronal última tanda de ciencia, paquete '+newest.pack);
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trivial-tv-v2'));s.stage='question';s.question=Object.assign({},TRIVIA_EXTRA.dep[TRIVIA_EXTRA.dep.length-1],{cat:5});s.context={kind:'quick',cat:5,active:0,respondent:0,time:20,responses:{}};s.deadline=Date.now()+20000;delete s.remaining;localStorage.setItem('trivial-tv-v2',JSON.stringify(s));});await page.reload();await page.click('#resume');await page.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.duration>2);
 const newestSport=await page.evaluate(async()=>{const q=JSON.parse(localStorage.getItem('trivial-tv-v2')).question,i=await fetch('audio/voice/index.json?v=neural7').then(r=>r.json());return {id:q.id,plan:GameAudio.diagnostics().plan,expected:[i.questions[q.q],...q.o.flatMap((o,n)=>[i.cues[n],i.answers[o]])],pack:i.clips[i.questions[q.q]][0]};});assert(newestSport.pack>=267);assert.deepEqual(newestSport.plan,newestSport.expected);console.log('OK voz neuronal última tanda de deportes, paquete '+newestSport.pack);await page.close();

 // A TV without a Blob URL implementation must still play the same MP3 through its data URL.
 const fallback=await browser.newPage({viewport:{width:1920,height:1080}});
 await fallback.addInitScript(()=>{localStorage.removeItem('trivial-tv-settings-audio-v1');if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});try{Object.defineProperty(URL,'createObjectURL',{value:undefined});}catch(e){}Math.random=()=>0;});
 await fallback.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await fallback.click('[data-mode="quick"]');await fallback.click('[data-setting="count"][data-value="1"]');await fallback.click('#start');
 await fallback.waitForFunction(()=>window.GameAudio.diagnostics().playback==='data'&&!document.getElementById('narrationAudio').paused&&document.getElementById('narrationAudio').duration>0,{},{timeout:28000});
 assert((await fallback.locator('#narrationAudio').getAttribute('src')).startsWith('data:audio/mpeg;base64,'));
 console.log('OK alternativa data URL con MP3 real en reproducción.');await fallback.close();
 // If the network fails and the TV has no premium local voice, resume the game without robotic speech.
 const missing=await browser.newPage({viewport:{width:1920,height:1080}});
 await missing.addInitScript(()=>{localStorage.removeItem('trivial-tv-settings-audio-v1');if(window.speechSynthesis)Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]});Math.random=()=>0;});
 await missing.route('**/audio/voice/index.json*',r=>r.abort());await missing.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
 await missing.click('[data-mode="quick"]');await missing.click('[data-setting="count"][data-value="1"]');await missing.click('[data-setting="seconds"][data-value="20"]');await missing.click('#start');
 await missing.waitForFunction(()=>document.getElementById('voiceStatus').textContent.includes('Voz natural no disponible')&&JSON.parse(localStorage.getItem('trivial-tv-v2')).deadline>Date.now());
 assert(await missing.evaluate(()=>!GameAudio.diagnostics().active&&document.getElementById('narrationAudio').paused&&document.getElementById('backgroundMusic').volume>.1));
 console.log('OK cuando falla la descarga no hay voz robótica y se reanuda el temporizador.');await missing.close();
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
 const playlistSize=await fx.evaluate(()=>GameAudio.diagnostics().musicTrackCount);assert.equal(playlistSize,20);
 for(let n=0;n<playlistSize+2;n++){
  const m=await fx.evaluate(()=>({track:GameAudio.diagnostics().musicTrack,changes:GameAudio.diagnostics().musicChanges,duration:backgroundMusic.duration,loop:backgroundMusic.loop}));
  assert(m.duration>=45&&m.duration<=100);assert.equal(m.loop,false);if(played.length)assert.notEqual(m.track,played[played.length-1]);played.push(m.track);
  await fx.evaluate(()=>{backgroundMusic.dispatchEvent(new Event('ended'));});
  await fx.waitForFunction(ch=>GameAudio.diagnostics().musicChanges>ch&&backgroundMusic.duration>40&&!backgroundMusic.paused,m.changes);
 }
 assert.equal(new Set(played.slice(0,playlistSize)).size,playlistSize);console.log('OK playlist real sin repeticiones inmediatas:',played.join(', '));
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
 console.log('OK seis fanfarrias originales, click sin hover ni interrupción, efectos MP3 predecodificados, mute y persistencia.');await fx.close();
 const oldTV=await browser.newPage({viewport:{width:1920,height:1080}});
 await oldTV.addInitScript(()=>{Object.defineProperty(window,'AudioContext',{value:undefined});Object.defineProperty(window,'webkitAudioContext',{value:undefined});localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({music:true,voice:false}));});
 await oldTV.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await oldTV.click('[data-mode="quick"]');
 assert.equal(await oldTV.evaluate(()=>GameAudio.effect('dice')),true);
 await oldTV.waitForFunction(()=>GameAudio.diagnostics().effectPlaying&&GameAudio.diagnostics().effectEngine==='htmlaudio');
 console.log('OK fallback real HTMLAudio sin Web Audio.');await oldTV.close();
 // Simulated old Samsung/Tizen media stack: one predecoded PCM WAV, normal recorded rate,
 // no music decoder or click effect running during the narration.
 const ua='Mozilla/5.0 (SMART-TV; Linux; Tizen 5.0) AppleWebKit/537.36 SamsungBrowser/2.2 TV Safari/537.36';
 const tv=await browser.newPage({viewport:{width:1920,height:1080},userAgent:ua});
 await tv.addInitScript(()=>{Math.random=()=>0;localStorage.removeItem('trivial-tv-settings-audio-v1');});
 await tv.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await tv.click('[data-mode="quick"]');await tv.click('[data-setting="count"][data-value="1"]');await tv.click('[data-setting="seconds"][data-value="20"]');await tv.click('#start');
 await tv.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.duration>2);
 const td=await tv.evaluate(()=>({d:GameAudio.diagnostics(),musicPaused:backgroundMusic.paused,duration:narrationAudio.duration}));
 assert(td.d.tvCompatibility);assert.equal(td.d.narrationRate,1);assert.equal(td.d.narrationFormat,'audio/wav');assert(td.musicPaused);assert(td.duration>5);assert(td.d.voiceRequestPeak<=2);assert.equal(td.d.voiceRequests,0);
 await tv.evaluate(()=>GameAudio.setVoice(false,true));await tv.waitForFunction(()=>!backgroundMusic.paused&&JSON.parse(localStorage.getItem('trivial-tv-v2')).deadline>Date.now());
 console.log('OK Samsung simulado: WAV predecodificado, reproducción a velocidad nativa, música pausada/reanudada y máximo dos solicitudes.');await tv.close();
 const tvFallback=await browser.newPage({viewport:{width:1920,height:1080},userAgent:ua});
 await tvFallback.addInitScript(()=>{Math.random=()=>0;Object.defineProperty(window,'AudioContext',{value:undefined});Object.defineProperty(window,'webkitAudioContext',{value:undefined});localStorage.removeItem('trivial-tv-settings-audio-v1');});
 await tvFallback.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await tvFallback.click('[data-mode="quick"]');await tvFallback.click('[data-setting="count"][data-value="1"]');await tvFallback.click('#start');
 await tvFallback.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.duration>2);
 assert(await tvFallback.evaluate(()=>GameAudio.diagnostics().tvCompatibility&&GameAudio.diagnostics().narrationFormat==='audio/mpeg'&&narrationAudio.playbackRate===1&&backgroundMusic.paused));
 console.log('OK Samsung sin Web Audio: MP3 completo a velocidad nativa, sin sintetizador.');await tvFallback.close();
 const rateFallback=await browser.newPage({viewport:{width:1920,height:1080}});
 await rateFallback.addInitScript(()=>{Math.random=()=>0;localStorage.removeItem('trivial-tv-settings-audio-v1');const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.id==='narrationAudio'&&this.playbackRate<1)return Promise.reject(new Error('Rate unsupported'));return original.call(this);};});
 await rateFallback.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await rateFallback.click('[data-mode="quick"]');await rateFallback.click('[data-setting="count"][data-value="1"]');await rateFallback.click('#start');await rateFallback.waitForFunction(()=>GameAudio.diagnostics().engine==='neural'&&!narrationAudio.paused&&narrationAudio.playbackRate===1);
 console.log('OK recuperación automática cuando el motor multimedia rechaza la velocidad reducida.');await rateFallback.close();
 const manual=await browser.newPage();await manual.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');assert.equal(await manual.evaluate(()=>GameAudio.compatibilityEnabled()),false);await manual.click('#settingsButton');await manual.click('#compatibilityToggle');assert.equal(await manual.locator('#compatibilityToggle').getAttribute('aria-pressed'),'true');assert(await manual.evaluate(()=>GameAudio.compatibilityEnabled()&&JSON.parse(localStorage.getItem('trivial-tv-settings-audio-v1')).compatible===true));await manual.reload();assert(await manual.evaluate(()=>GameAudio.compatibilityEnabled()));await manual.evaluate(()=>GameAudio.setCompatible(null));assert.equal(await manual.evaluate(()=>GameAudio.compatibilityEnabled()),false);
 console.log('OK compatibilidad manual persistente y restablecimiento automático.');await manual.close();
 const cancellation=await browser.newPage({viewport:{width:1920,height:1080},userAgent:ua});
 await cancellation.addInitScript(()=>{Math.random=()=>0;localStorage.removeItem('trivial-tv-settings-audio-v1');}); await cancellation.route('**/audio/voice/pack-*.mp3*',async r=>{await new Promise(resolve=>setTimeout(resolve,1500));try{await r.continue();}catch(e){}});
 await cancellation.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');await cancellation.click('[data-mode="quick"]');await cancellation.click('[data-setting="count"][data-value="1"]');await cancellation.click('#start');await cancellation.waitForFunction(()=>GameAudio.diagnostics().voiceRequests>0); await cancellation.click('#answer0');await cancellation.waitForSelector('#next');await cancellation.waitForFunction(()=>GameAudio.diagnostics().voiceRequests===0&&!GameAudio.diagnostics().active);await cancellation.waitForTimeout(1700);assert(await cancellation.evaluate(()=>narrationAudio.paused&&!GameAudio.diagnostics().active));
 console.log('OK peticiones de grabaciones canceladas al responder; no reaparece voz obsoleta.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
