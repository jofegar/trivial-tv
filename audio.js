/* Local game audio: original music + Spanish native speech, with an independent offline renderer. */
(function(){
'use strict';
var KEY='trivial-tv-settings-audio-v1',prefs={music:true,voice:true},music=document.getElementById('backgroundMusic'),speech=document.getElementById('narrationAudio'),frame=null,frameReady=false,frameFailed=false,job=null,serial=0,unlocked=false,cacheText=null,cacheAudio=null,normalVolume=.155,duckVolume=.038;
try{var stored=JSON.parse(localStorage.getItem(KEY)||'null');if(stored){prefs.music=stored.music!==false;prefs.voice=stored.voice!==false;}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(e){}}
function byId(id){return document.getElementById(id);}
function control(){var m=byId('musicToggle'),v=byId('voiceToggle');if(m){m.textContent='♪ Música: '+(prefs.music?'sí':'no');m.setAttribute('aria-pressed',String(prefs.music));}if(v){v.textContent='🔊 Voz: '+(prefs.voice?'sí':'no');v.setAttribute('aria-pressed',String(prefs.voice));}}
function status(text){var el=byId('voiceStatus');if(el)el.textContent=text||'';}
function volume(){if(music)music.volume=job?duckVolume:normalVolume;}
function startMusic(){if(!music||!prefs.music||!unlocked)return;volume();if(music.paused){try{var pr=music.play();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}}}
function nativeVoice(){try{if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return null;var vs=window.speechSynthesis.getVoices()||[];return vs.filter(function(v){return /^es[-_]ES$/i.test(v.lang);})[0]||vs.filter(function(v){return /^es(?:[-_]|$)/i.test(v.lang);})[0]||null;}catch(e){return null;}}
function targetOrigin(){return location.origin==='null'?'*':location.origin;}
function frameMessage(e){if(!frame||e.source!==frame.contentWindow||(location.origin!=='null'&&e.origin!==location.origin))return;var m=e.data;if(!m)return;
 if(m.kind==='trivial-speech-ready'){frameReady=!!m.ok;frameFailed=!m.ok;if(job&&job.engine==='offline'){if(frameReady)postRender(job);else fail(job.id,'No se pudo cargar la voz de respaldo.');}}
 if(m.kind==='trivial-speech-result'&&job&&job.engine==='offline'&&m.id===job.id){if(!m.ok||typeof m.data!=='string'||!/^data:audio\//.test(m.data)){fail(job.id,'No se pudo generar la narración.');return;}cacheText=job.text;cacheAudio=m.data;playRendered(job,m.data);}
}
function initFrame(){if(frame||frameFailed)return;frame=document.createElement('iframe');frame.title='Motor de narración local';frame.setAttribute('aria-hidden','true');frame.style.cssText='position:absolute;width:0;height:0;border:0;visibility:hidden;pointer-events:none';frame.src='vendor/mespeak/renderer.html';document.body.appendChild(frame);}
function unlock(){if(!unlocked){unlocked=true;if(prefs.voice&&!nativeVoice())initFrame();}startMusic();}
function clearTimer(j){if(j&&j.timer)clearTimeout(j.timer);}
function finish(id,msg){if(!job||job.id!==id)return;var j=job;job=null;clearTimer(j);if(speech){speech.onended=null;speech.onerror=null;}status(msg||'');volume();startMusic();if(j.done)j.done();}
function silence(notify){if(!job)return;var j=job;job=null;clearTimer(j);try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}if(speech){speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}}status('');volume();if(notify&&j.done)j.done();}
function fail(id,text){if(!job||job.id!==id)return;job.engine='failed';try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}if(speech){speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}}finish(id,text||'Pulsa Repetir para intentar la narración de nuevo.');}
function postRender(j){if(!job||job.id!==j.id||j.sent)return;j.sent=true;try{frame.contentWindow.postMessage({kind:'trivial-speech-render',id:j.id,text:j.text},targetOrigin());}catch(e){fail(j.id,'No se pudo cargar el narrador.');}}
function playRendered(j,data){if(!job||job.id!==j.id)return;clearTimer(j);
 if(!speech){fail(j.id,'Audio no disponible.');return;}status('🔊 Narrando…');
 try{speech.onended=function(){finish(j.id);};speech.onerror=function(){fail(j.id,'La tele no pudo reproducir la voz.');};speech.src=data;speech.volume=.86;var pr=speech.play();if(pr&&pr.catch)pr.catch(function(){fail(j.id,'Pulsa Repetir para activar la voz.');});j.timer=setTimeout(function(){fail(j.id,'Narración terminada.');},Math.min(90000,12000+j.text.length*180));}
 catch(e){fail(j.id,'Pulsa Repetir para activar la voz.');}}
function offline(j){if(!job||job.id!==j.id)return;j.engine='offline';clearTimer(j);try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}status('Preparando narración…');if(cacheText===j.text&&cacheAudio){playRendered(j,cacheAudio);return;}if(frameFailed){fail(j.id,'Voz no disponible en este navegador.');return;}j.timer=setTimeout(function(){fail(j.id,'La voz de respaldo tarda demasiado. Pulsa Repetir.');},18000);initFrame();if(frameReady)postRender(j);}
function speak(text,done){silence(false);if(!prefs.voice||!text)return false;unlock();var j={id:++serial,text:String(text),done:done||null,engine:'native',timer:null,sent:false};job=j;volume();status('🔊 Narrando…');var v=nativeVoice();if(!v){offline(j);return !!job;}
 try{var u=new SpeechSynthesisUtterance(j.text);u.voice=v;u.lang=v.lang||'es-ES';u.rate=.94;u.pitch=1;u.volume=.9;j.utterance=u;
 u.onstart=function(){if(job&&job.id===j.id&&job.engine==='native'){clearTimer(j);status('🔊 Narrando…');j.timer=setTimeout(function(){if(job&&job.id===j.id)offline(j);},Math.min(90000,14000+j.text.length*190));}};
 u.onend=function(){if(job&&job.id===j.id&&job.engine==='native')finish(j.id);};
 u.onerror=function(){if(job&&job.id===j.id&&job.engine==='native')offline(j);};
 j.timer=setTimeout(function(){if(job&&job.id===j.id)offline(j);},4000);window.speechSynthesis.speak(u);
 }catch(e){offline(j);}return !!job;}
function setVoice(on,emit){prefs.voice=!!on;if(!prefs.voice)silence(true);else unlock();save();control();if(emit!==false){try{document.dispatchEvent(new CustomEvent('trivial-voice-change',{detail:prefs.voice}));}catch(e){}}}
function formatQuestion(q){return q.q+' Opciones. '+q.o.map(function(o,i){return ['A','B','C','D'][i]+'. '+o+'.';}).join(' ');}
var mt=byId('musicToggle'),vt=byId('voiceToggle');
if(mt)mt.addEventListener('click',function(){prefs.music=!prefs.music;if(prefs.music){unlock();startMusic();}else if(music)music.pause();save();control();});
if(vt)vt.addEventListener('click',function(){setVoice(!prefs.voice,true);});
document.addEventListener('click',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('touchstart',unlock,true);
window.addEventListener('message',frameMessage);
control();volume();
window.GameAudio={speak:speak,stop:silence,formatQuestion:formatQuestion,setVoice:setVoice,enabled:function(){return prefs.voice;},settings:function(){return {voice:prefs.voice,music:prefs.music};},diagnostics:function(){return {engine:job&&job.engine,active:!!job,offlineReady:frameReady,cache:!!cacheAudio,musicPlaying:!!music&&!music.paused,ducked:!!job};}};
})();
