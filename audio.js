/* Narración neuronal española prerenderizada + música original de fondo.
 * MP3 estándar, sin descargar el modelo a la televisión y sin servicio externo.
 * Los archivos contienen clips MP3 independientes sin etiquetas ni cabecera Xing.
 * Se extraen mediante HTTP Range (o se recortan si el servidor envía el paquete entero)
 * y se concatenan en el orden de las alternativas que realmente se muestran.
 */
(function(){
'use strict';
var KEY='trivial-tv-settings-audio-v1',prefs={music:true,voice:true},music=document.getElementById('backgroundMusic'),speech=document.getElementById('narrationAudio');
var job=null,serial=0,unlocked=false,normalVolume=.155,duckVolume=.038,voiceIndex=null,indexWaiters=null,clipCache={},clipOrder=[],clipBytes=0,packCache={},packOrder=[],packBytes=0,lastText=null,lastQuestion=null,lastKey=null,lastParts=null,lastPlayback=null;
var BASE='audio/voice/',VERSION='?v=neural1';
try{var stored=JSON.parse(localStorage.getItem(KEY)||'null');if(stored){prefs.music=stored.music!==false;prefs.voice=stored.voice!==false;}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(e){}}
function byId(id){return document.getElementById(id);}
function control(){var m=byId('musicToggle'),v=byId('voiceToggle');if(m){m.textContent='♪ Música: '+(prefs.music?'sí':'no');m.setAttribute('aria-pressed',String(prefs.music));}if(v){v.textContent='🔊 Voz: '+(prefs.voice?'sí':'no');v.setAttribute('aria-pressed',String(prefs.voice));}}
function status(text){var el=byId('voiceStatus');if(el)el.textContent=text||'';}
function volume(){if(music)music.volume=job?duckVolume:normalVolume;}
function startMusic(){if(!music||!prefs.music||!unlocked)return;volume();if(music.paused){try{var pr=music.play();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}}}
function premiumVoice(){try{if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return null;var vs=window.speechSynthesis.getVoices()||[];var es=vs.filter(function(v){return /^es(?:[-_]|$)/i.test(v.lang)&&v.localService!==false&&/natural|neural|enhanced|premium/i.test(v.name||'');});return es.filter(function(v){return /^es[-_]ES$/i.test(v.lang);})[0]||es[0]||null;}catch(e){return null;}}
function own(o,k){return o&&Object.prototype.hasOwnProperty.call(o,k);}
function keyFor(q){return JSON.stringify([q.q].concat(q.o));}
function getIndex(cb){if(voiceIndex){cb(null,voiceIndex);return;}if(indexWaiters){indexWaiters.push(cb);return;}indexWaiters=[cb];
 var x=new XMLHttpRequest(),ended=false;function complete(err,data){if(ended)return;ended=true;var callbacks=indexWaiters||[];indexWaiters=null;if(!err)voiceIndex=data;callbacks.forEach(function(fn){fn(err,data);});}
 try{x.open('GET',BASE+'index.json'+VERSION,true);x.timeout=12000;x.onload=function(){if(x.status!==200&&x.status!==0){complete(new Error('Índice no disponible'));return;}try{var d=JSON.parse(x.responseText);if(d.version!==1||!d.clips||!d.sizes||!d.questions||!d.answers||!d.cues||d.cues.length!==4)throw new Error('Índice de voz inválido');complete(null,d);}catch(e){complete(e);}};x.onerror=x.ontimeout=function(){complete(new Error('No se pudo cargar el índice'));};x.send();}catch(e){complete(e);}}
function lruGet(cache,order,key){if(!own(cache,key))return null;var at=order.indexOf(key);if(at>=0)order.splice(at,1);order.push(key);return cache[key];}
function lruSet(cache,order,key,data,limit,bytes){var old=own(cache,key)?cache[key]:null;if(old){bytes-=old.byteLength;var at=order.indexOf(key);if(at>=0)order.splice(at,1);}cache[key]=data;order.push(key);bytes+=data.byteLength;while(bytes>limit&&order.length>1){var k=order.shift();bytes-=cache[k].byteLength;delete cache[k];}return bytes;}
function sliceBytes(b,start,end){return b.slice?b.slice(start,end):new Uint8Array(new Uint8Array(b,start,end-start)).buffer;}
function packPath(i){return BASE+'pack-'+('00'+i).slice(-3)+'.mp3'+VERSION;}
function resolvePlan(q){if(!voiceIndex||!q||!Array.isArray(q.o)||q.o.length!==4||!own(voiceIndex.questions,q.q))throw new Error('No hay grabación de esta pregunta');var ids=[voiceIndex.questions[q.q]];q.o.forEach(function(o,i){if(!own(voiceIndex.answers,o))throw new Error('No hay grabación de una opción');ids.push(voiceIndex.cues[i],voiceIndex.answers[o]);});return ids;}
function loadClips(ids,done){var result=new Array(ids.length),groups={},pending=0,failed=false;
 function capture(i,b){result[i]=b;}
 function error(e){if(!failed){failed=true;done(e);}}
 function finished(){if(!failed&&pending===0)done(null,result);}
 // Group nearby ranges in the same pack, e.g. the four fixed letter cues.
 try{ids.forEach(function(id,i){var k=String(id),hit=lruGet(clipCache,clipOrder,k);if(hit){capture(i,hit);return;}var a=voiceIndex.clips[id];if(!a||a.length!==3||a[2]<=0)throw new Error('Referencia de voz inválida');var p=String(a[0]),whole=lruGet(packCache,packOrder,p);if(whole){var b=sliceBytes(whole,a[1],a[1]+a[2]);capture(i,b);clipBytes=lruSet(clipCache,clipOrder,k,b,4*1024*1024,clipBytes);return;}(groups[p]||(groups[p]=[])).push({id:k,i:i,start:a[1],end:a[1]+a[2]});});}catch(e){error(e);return;}
 var requests=[];Object.keys(groups).forEach(function(p){var items=groups[p].sort(function(a,b){return a.start-b.start;}),g=null;items.forEach(function(a){if(!g||a.start>g.end+24000){g={p:+p,start:a.start,end:a.end,items:[]};requests.push(g);}g.end=Math.max(g.end,a.end);g.items.push(a);});});
 pending=requests.length;if(!pending){finished();return;}requests.forEach(function(g){var x=new XMLHttpRequest(),settled=false;function bad(){if(!settled){settled=true;error(new Error('Audio no disponible'));}}try{x.open('GET',packPath(g.p),true);var binaryText=false;try{x.responseType='arraybuffer';}catch(e){}if(x.responseType!=='arraybuffer'&&x.overrideMimeType){x.overrideMimeType('text/plain; charset=x-user-defined');binaryText=true;}x.timeout=13000;x.setRequestHeader('Range','bytes='+g.start+'-'+(g.end-1));x.onload=function(){if(settled)return;var data=x.response,base=g.start;if(binaryText){var raw=x.responseText,u=new Uint8Array(raw.length);for(var n=0;n<raw.length;n++)u[n]=raw.charCodeAt(n)&255;data=u.buffer;}if(!data){bad();return;}if((x.status===200||x.status===0)&&data.byteLength===voiceIndex.sizes[g.p]){base=0;packBytes=lruSet(packCache,packOrder,String(g.p),data,4*1024*1024,packBytes);}else if(x.status!==206||data.byteLength!==g.end-g.start){bad();return;}settled=true;try{g.items.forEach(function(a){var b=sliceBytes(data,a.start-base,a.end-base);if(b.byteLength!==a.end-a.start)throw new Error('Audio truncado');capture(a.i,b);clipBytes=lruSet(clipCache,clipOrder,a.id,b,4*1024*1024,clipBytes);});}catch(e){error(e);return;}pending--;finished();};x.onerror=x.ontimeout=x.onabort=bad;x.send();}catch(e){bad();}});}
function prefetchCues(){getIndex(function(err,d){if(!err)loadClips(d.cues,function(){});});}
function unlock(){if(!unlocked){unlocked=true;if(prefs.voice)prefetchCues();}startMusic();}
function clearTimer(j){if(j&&j.timer){clearTimeout(j.timer);j.timer=null;}}
function release(j){if(!j)return;clearTimer(j);if(speech){speech.onended=null;speech.onerror=null;}if(j.blobUrl){try{(window.URL||window.webkitURL).revokeObjectURL(j.blobUrl);}catch(e){}j.blobUrl=null;}}
function finish(id,msg){if(!job||job.id!==id)return;var j=job;job=null;release(j);status(msg||'');volume();startMusic();if(j.done)j.done();}
function silence(notify){if(!job)return;var j=job;job=null;try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}if(speech){speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}}release(j);status('');volume();if(notify&&j.done)j.done();}
function fail(id,text){if(!job||job.id!==id)return;var j=job;try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}if(speech){speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}}finish(id,text||'No se pudo cargar la voz natural. Pulsa Repetir.');}
function nativeFallback(j){if(!job||job.id!==j.id)return;clearTimer(j);var v=premiumVoice();if(!v){fail(j.id,'Voz natural no disponible. Pulsa Repetir para reintentar.');return;}j.engine='native-premium';status('🔊 Narrando…');
 try{var u=new SpeechSynthesisUtterance(j.text);u.voice=v;u.lang=v.lang||'es-ES';u.rate=.97;u.pitch=1;u.volume=.9;j.utterance=u;
 u.onstart=function(){if(job&&job.id===j.id){clearTimer(j);j.timer=setTimeout(function(){fail(j.id,'Narración terminada.');},Math.min(90000,14000+j.text.length*190));}};
 u.onend=function(){finish(j.id);};u.onerror=function(){fail(j.id);};j.timer=setTimeout(function(){fail(j.id);},4000);window.speechSynthesis.speak(u);}catch(e){fail(j.id);}}
function asDataUri(parts){var blocks=[];parts.forEach(function(p){var u=new Uint8Array(p);for(var i=0;i<u.length;i+=8192){blocks.push(String.fromCharCode.apply(null,u.subarray(i,Math.min(u.length,i+8192))));}});return 'data:audio/mpeg;base64,'+btoa(blocks.join(''));}
function playParts(j,parts,forceData){if(!job||job.id!==j.id)return;clearTimer(j);if(!speech){fail(j.id);return;}if(j.blobUrl){try{(window.URL||window.webkitURL).revokeObjectURL(j.blobUrl);}catch(e){}j.blobUrl=null;}
 var src;try{if(!forceData&&window.Blob&&(window.URL||window.webkitURL)&&(window.URL||window.webkitURL).createObjectURL){j.blobUrl=(window.URL||window.webkitURL).createObjectURL(new Blob(parts,{type:'audio/mpeg'}));src=j.blobUrl;}else{src=asDataUri(parts);forceData=true;}}catch(e){if(!forceData){playParts(j,parts,true);return;}nativeFallback(j);return;}
 j.engine='neural';j.playback=forceData?'data':'blob';lastPlayback=j.playback;status('🔊 Narrando…');
 var retried=false;function retry(){if(!job||job.id!==j.id||retried)return;retried=true;speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}if(!forceData){playParts(j,parts,true);return;}nativeFallback(j);}
 try{speech.onended=function(){finish(j.id);};speech.onerror=retry;speech.src=src;speech.volume=.86;var pr=speech.play();if(pr&&pr.catch)pr.catch(retry);j.timer=setTimeout(function(){if(job&&job.id===j.id)fail(j.id,'Narración terminada.');},Math.min(90000,14000+j.text.length*210));}catch(e){retry();}}
function begin(q,text,done){silence(false);if(!prefs.voice||!text)return false;unlock();var j={id:++serial,text:String(text),done:done||null,engine:'loading-neural',timer:null,blobUrl:null,plan:null};job=j;volume();status('Preparando voz natural…');
 if(!q){nativeFallback(j);return !!job;}
 var key=keyFor(q);if(lastKey===key&&lastParts){try{j.plan=resolvePlan(q);}catch(e){}playParts(j,lastParts,false);return !!job;}
 j.timer=setTimeout(function(){if(job&&job.id===j.id)nativeFallback(j);},25000);
 getIndex(function(err){if(!job||job.id!==j.id||j.engine!=='loading-neural')return;if(err){nativeFallback(j);return;}try{j.plan=resolvePlan(q);}catch(e){nativeFallback(j);return;}loadClips(j.plan,function(e,parts){if(!job||job.id!==j.id||j.engine!=='loading-neural')return;if(e){nativeFallback(j);return;}lastKey=key;lastParts=parts;playParts(j,parts,false);});});return !!job;}
function formatQuestion(q){lastQuestion=q;lastText=q.q+' Opciones. '+q.o.map(function(o,i){return ['A','B','C','D'][i]+'. '+o+'.';}).join(' ');return lastText;}
function speakQuestion(q,done){return begin(q,formatQuestion(q),done);}
function speak(text,done){return begin(text===lastText?lastQuestion:null,text,done);}
function setVoice(on,emit){prefs.voice=!!on;if(!prefs.voice)silence(true);else{unlock();prefetchCues();}save();control();if(emit!==false){try{document.dispatchEvent(new CustomEvent('trivial-voice-change',{detail:prefs.voice}));}catch(e){}}}
var mt=byId('musicToggle'),vt=byId('voiceToggle');if(mt)mt.addEventListener('click',function(){prefs.music=!prefs.music;if(prefs.music){unlock();startMusic();}else if(music)music.pause();save();control();});if(vt)vt.addEventListener('click',function(){setVoice(!prefs.voice,true);});
document.addEventListener('click',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('touchstart',unlock,true);
control();volume();
window.GameAudio={speak:speak,speakQuestion:speakQuestion,stop:silence,formatQuestion:formatQuestion,setVoice:setVoice,enabled:function(){return prefs.voice;},settings:function(){return {voice:prefs.voice,music:prefs.music};},diagnostics:function(){return {engine:job&&job.engine,active:!!job,neuralReady:!!voiceIndex,cache:!!lastParts,clipCount:voiceIndex?voiceIndex.clips.length:0,musicPlaying:!!music&&!music.paused,ducked:!!job,plan:job&&job.plan,playback:lastPlayback};}};
})();
