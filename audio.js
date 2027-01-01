/* Narración neuronal española prerenderizada + música original de fondo.
 * MP3 estándar, sin descargar el modelo a la televisión y sin servicio externo.
 * Los archivos contienen clips MP3 independientes sin etiquetas ni cabecera Xing.
 * Se extraen mediante HTTP Range (o se recortan si el servidor envía el paquete entero)
 * y se concatenan en el orden de las alternativas que realmente se muestran.
 */
(function(){
'use strict';
var KEY='trivial-tv-settings-audio-v1',prefs={music:true,voice:true,effects:true,compatible:null},music=document.getElementById('backgroundMusic'),speech=document.getElementById('narrationAudio');
var job=null,serial=0,unlocked=false,normalVolume=.155,duckVolume=.038,voiceIndex=null,indexWaiters=null,clipCache={},clipOrder=[],clipBytes=0,packCache={},packOrder=[],packBytes=0,lastText=null,lastQuestion=null,lastKey=null,lastParts=null,lastPlayback=null;
var BASE='audio/voice/',VERSION='?v=neural1',INDEX_VERSION='?v=neural8',RATE=.84;
var AUTO_TV=/Tizen|SMART[- ]?TV|SamsungTV|HbbTV|Web0S|webOS|NetCast/i.test(navigator.userAgent||''),TV=AUTO_TV,voiceRate=TV?1:RATE,voiceContext=null,networkActive=0,networkPeak=0,lastFormat=null,lastPcm=null,lastPcmKey=null;
var sounds={},currentEffect=null,effectKind=null,effectCount=0,fxContext=null,fxBuffers={},fxQueue=[],fxLoading=0,fxSource=null,fxGain=null,fxEngine=null,uiSource=null,uiGain=null,uiCount=0,uiPlaying=false;
// One standard MP3 at a time; original soundtrack collections are mixed
// in a persistent shuffled cycle, with genre alternation whenever possible.
var musicStyles={
 clasica:{label:'Variada original',tracks:['pistas','cuenta-atras','misterio','en-juego','reloj-de-sombras','codigo-rojo','callejon-azul','expedicion','observatorio','punto-de-mira','salon-de-enigmas','circuito-neon','rumbo-sur','ultima-oportunidad','contratiempo','el-laberinto','gran-final','luces-de-ciudad','mas-alla-del-mapa','silencio-estrategico']},
 anime:{label:'Aventura anime',tracks:['nebulosa-de-jade','horizonte-azul','arena-celeste','cielo-de-cometas']},
 deporte:{label:'Cine deportivo',tracks:['ultimo-entrenamiento','un-paso-mas','luz-del-estadio','la-remontada']},
 fantasia:{label:'Fantasía mágica',tracks:['bosque-de-luciernagas','salon-de-cristal','mapa-de-estrellas','despertar-del-reino']},
 oscura:{label:'Ciencia ficción oscura',tracks:['umbral-de-hierro','orbita-sin-sol','catedral-en-ruinas','legion-estelar']},
 lugubre:{label:'Lúgubre',tracks:['campanas-de-ceniza','la-noche-sin-luna']},
 epica:{label:'Épica',tracks:['la-ultima-frontera','corona-de-fuego']}
};
var styleKeys=Object.keys(musicStyles),musicTracks=[],styleOf={},activeStyles=styleKeys.slice(),musicBag=[],musicTrack=null,musicLast=null,musicChanges=0,musicErrors=0;
styleKeys.forEach(function(style){musicStyles[style].tracks.forEach(function(track){musicTracks.push(track);styleOf[track]=style;});});
var MUSIC_KEY='trivial-tv-music-cycle-v3',STYLE_KEY='trivial-tv-music-styles-v1';
function eligibleTracks(){return musicTracks.filter(function(track){return activeStyles.indexOf(styleOf[track])>=0;});}
function shuffled(list){var out=list.slice();for(var i=out.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=out[i];out[i]=out[j];out[j]=t;}return out;}
try{
 var storedStyles=JSON.parse(localStorage.getItem(STYLE_KEY)||'null');
 if(Array.isArray(storedStyles)){var validStyles=styleKeys.filter(function(style){return storedStyles.indexOf(style)>=0;});if(validStyles.length)activeStyles=validStyles;}
 var currentCycle=JSON.parse(localStorage.getItem(MUSIC_KEY)||'null'),legacyCycle=!currentCycle&&JSON.parse(localStorage.getItem('trivial-tv-music-cycle-v2')||'null'),remembered=currentCycle||legacyCycle,eligible=eligibleTracks();
 if(remembered&&Array.isArray(remembered.bag)){
  musicLast=musicTracks.indexOf(remembered.last)>=0?remembered.last:null;
  remembered.bag.forEach(function(track){if(track!==musicLast&&eligible.indexOf(track)>=0&&musicBag.indexOf(track)<0)musicBag.push(track);});
  // v4.6 has already played part of the old playlist. Include the twenty
  // new tracks in its remaining cycle rather than clearing prior progress.
  if(legacyCycle){musicBag=shuffled(musicBag.concat(eligible.filter(function(track){return styleOf[track]!=='clasica'&&track!==musicLast;})));}
 }
}catch(e){}
function saveMusic(){try{localStorage.setItem(STYLE_KEY,JSON.stringify(activeStyles));localStorage.setItem(MUSIC_KEY,JSON.stringify({last:musicTrack||musicLast,bag:musicBag,styles:activeStyles}));}catch(e){}}
function musicControls(){
 var next=byId('musicNext'),name=byId('musicNow'),hint=byId('musicStyleHint'),all=byId('musicAllStyles'),eligible=eligibleTracks();
 if(next)next.disabled=!prefs.music;if(name)name.textContent=musicTrack?'♫ '+musicTrack.replace(/-/g,' ')+' · '+musicStyles[styleOf[musicTrack]].label:eligible.length+' pistas instrumentales · orden aleatorio';
 if(hint)hint.textContent=eligible.length+' pistas seleccionadas · alternan estilos automáticamente sin repetir hasta completar el ciclo.';
 if(all)all.setAttribute('aria-pressed',String(activeStyles.length===styleKeys.length));
 Array.prototype.forEach.call(document.querySelectorAll('[data-music-style]'),function(button){var style=button.getAttribute('data-music-style'),on=activeStyles.indexOf(style)>=0;button.setAttribute('aria-pressed',String(on));button.disabled=on&&activeStyles.length===1;});
}
function setMusicStyles(styles){
 var nextStyles=styleKeys.filter(function(style){return styles.indexOf(style)>=0;});if(!nextStyles.length||nextStyles.join(',')===activeStyles.join(','))return;
 activeStyles=nextStyles;var eligible=eligibleTracks(),previous=musicTrack||musicLast;
 // A deliberately changed mix starts a fresh cycle and never repeats the
 // track already sounding. No extra player or parallel network streams.
 musicBag=shuffled(eligible.filter(function(track){return track!==previous;}));
 if(musicTrack&&eligible.indexOf(musicTrack)<0){music.pause();musicTrack=null;try{music.removeAttribute('src');music.load();}catch(e){}}
 musicErrors=0;saveMusic();musicControls();startMusic();
}
if(music){music.loop=false;music.preload='none';try{music.removeAttribute('src');music.load();}catch(e){}}
var categories=['geo','his','art','sci','ent','dep'];
try{var stored=JSON.parse(localStorage.getItem(KEY)||'null');if(stored){prefs.music=stored.music!==false;prefs.voice=stored.voice!==false;prefs.effects=stored.effects!==false;prefs.compatible=typeof stored.compatible==='boolean'?stored.compatible:null;}}catch(e){}
TV=prefs.compatible===null?AUTO_TV:prefs.compatible;voiceRate=TV?1:RATE;
['step','dice','correct','incorrect','ui'].concat(categories.map(function(c){return 'wedge-'+c;})).forEach(function(kind){try{var a=typeof Audio==='function'?new Audio():document.createElement('audio');a.preload=TV?'none':'auto';a.src='audio/effects/'+kind+'.mp3?v='+(kind==='dice'?'3':kind==='step'?'2':'1');sounds[kind]=a;}catch(e){}});
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(e){}}
function byId(id){return document.getElementById(id);}
function control(){var m=byId('musicToggle'),v=byId('voiceToggle'),f=byId('effectsToggle'),c=byId('compatibilityToggle');if(m){m.textContent='♪ Música: '+(prefs.music?'sí':'no');m.setAttribute('aria-pressed',String(prefs.music));}if(v){v.textContent='🔊 Voz: '+(prefs.voice?'sí':'no');v.setAttribute('aria-pressed',String(prefs.voice));}if(f){f.textContent='🎮 Efectos: '+(prefs.effects?'sí':'no');f.setAttribute('aria-pressed',String(prefs.effects));}if(c){c.textContent='📺 Compatibilidad: '+(TV?'sí':'no');c.setAttribute('aria-pressed',String(TV));}musicControls();}
function status(text){var el=byId('voiceStatus');if(el)el.textContent=text||'';}
function volume(){if(music)music.volume=job?duckVolume:effectKind&&effectKind.indexOf('wedge-')===0 ? .075 : normalVolume;}
function selectMusic(){
 if(!music)return;var eligible=eligibleTracks();musicBag=musicBag.filter(function(track){return eligible.indexOf(track)>=0;});
 if(!musicBag.length)musicBag=shuffled(eligible);
 var last=musicTrack||musicLast,lastStyle=styleOf[last],counts={},i,chosen=-1,dominant=null;
 musicBag.forEach(function(track){var style=styleOf[track];counts[style]=(counts[style]||0)+1;});
 // Consume a dominant collection often enough that its remaining tracks do
 // not pile up at the end. Otherwise prefer the next different style in the
 // randomized bag. When only a single style is left, continue without repeats.
 Object.keys(counts).forEach(function(style){if(last&&style!==lastStyle&&counts[style]>=(musicBag.length-counts[style])){if(dominant===null||counts[style]>counts[dominant])dominant=style;}});
 if(dominant!==null)chosen=musicBag.findIndex(function(track){return styleOf[track]===dominant&&track!==last;});
 if(chosen<0)chosen=musicBag.findIndex(function(track){return styleOf[track]!==lastStyle&&track!==last;});
 if(chosen<0)chosen=musicBag.findIndex(function(track){return track!==last;});
 if(chosen<0)chosen=0;
 musicTrack=musicBag.splice(chosen,1)[0];musicLast=musicTrack;musicChanges++;saveMusic();music.src='audio/music/'+musicTrack+'.mp3?v='+(styleOf[musicTrack]==='clasica'?'2':'4.7');music.loop=false;volume();musicControls();
}
function startMusic(){if(!music||!prefs.music||!unlocked||(TV&&job))return;if(!musicTrack)selectMusic();volume();if(music.paused){try{var pr=music.play();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}}}
if(music){music.addEventListener('ended',function(){musicErrors=0;selectMusic();startMusic();});music.addEventListener('playing',function(){musicErrors=0;});music.addEventListener('error',function(){if(!musicTrack||!prefs.music||!unlocked||++musicErrors>=eligibleTracks().length)return;selectMusic();startMusic();});}

function own(o,k){return o&&Object.prototype.hasOwnProperty.call(o,k);}
function keyFor(q){return JSON.stringify([q.q].concat(q.o));}
function getIndex(cb){if(voiceIndex){cb(null,voiceIndex);return;}if(indexWaiters){indexWaiters.push(cb);return;}indexWaiters=[cb];
 var x=new XMLHttpRequest(),ended=false;function complete(err,data){if(ended)return;ended=true;var callbacks=indexWaiters||[];indexWaiters=null;if(!err)voiceIndex=data;callbacks.forEach(function(fn){fn(err,data);});}
 try{x.open('GET',BASE+'index.json'+INDEX_VERSION,true);x.timeout=12000;x.onload=function(){if(x.status!==200&&x.status!==0){complete(new Error('Índice no disponible'));return;}try{var d=JSON.parse(x.responseText);if(d.version!==1||!d.clips||!d.sizes||!d.questions||!d.answers||!d.cues||d.cues.length!==4)throw new Error('Índice de voz inválido');complete(null,d);}catch(e){complete(e);}};x.onerror=x.ontimeout=function(){complete(new Error('No se pudo cargar el índice'));};x.send();}catch(e){complete(e);}}
function lruGet(cache,order,key){if(!own(cache,key))return null;var at=order.indexOf(key);if(at>=0)order.splice(at,1);order.push(key);return cache[key];}
function lruSet(cache,order,key,data,limit,bytes){var old=own(cache,key)?cache[key]:null;if(old){bytes-=old.byteLength;var at=order.indexOf(key);if(at>=0)order.splice(at,1);}cache[key]=data;order.push(key);bytes+=data.byteLength;while(bytes>limit&&order.length>1){var k=order.shift();bytes-=cache[k].byteLength;delete cache[k];}return bytes;}
function sliceBytes(b,start,end){return b.slice?b.slice(start,end):new Uint8Array(new Uint8Array(b,start,end-start)).buffer;}
function packPath(i){return BASE+'pack-'+('00'+i).slice(-3)+'.mp3'+VERSION;}
function resolvePlan(q){if(!voiceIndex||!q||!Array.isArray(q.o)||q.o.length!==4||!own(voiceIndex.questions,q.q))throw new Error('No hay grabación de esta pregunta');var ids=[voiceIndex.questions[q.q]];q.o.forEach(function(o,i){if(!own(voiceIndex.answers,o))throw new Error('No hay grabación de una opción');ids.push(voiceIndex.cues[i],voiceIndex.answers[o]);});return ids;}
function loadClips(ids,done){var result=new Array(ids.length),groups={},requests=[],active=[],next=0,pending=0,failed=false,completed=false,limit=TV?2:4;
 function cancel(){if(completed)return;completed=true;active.slice().forEach(function(x){try{x.abort();}catch(e){}});}
 function error(e){if(!completed){cancel();done(e);}}
 function finished(){if(!completed&&pending===0){completed=true;done(null,result);}}
 try{ids.forEach(function(id,i){var k=String(id),hit=lruGet(clipCache,clipOrder,k);if(hit){result[i]=hit;return;}var a=voiceIndex.clips[id];if(!a||a.length!==3||a[2]<=0)throw new Error('Referencia de voz inválida');var p=String(a[0]),whole=lruGet(packCache,packOrder,p);if(whole){var b=sliceBytes(whole,a[1],a[1]+a[2]);result[i]=b;clipBytes=lruSet(clipCache,clipOrder,k,b,4*1024*1024,clipBytes);return;}(groups[p]||(groups[p]=[])).push({id:k,i:i,start:a[1],end:a[1]+a[2]});});}catch(e){error(e);return cancel;}
 Object.keys(groups).forEach(function(p){var items=groups[p].sort(function(a,b){return a.start-b.start;}),g=null;items.forEach(function(a){if(!g||a.start>g.end+24000){g={p:+p,start:a.start,end:a.end,items:[]};requests.push(g);}g.end=Math.max(g.end,a.end);g.items.push(a);});});pending=requests.length;
 function pump(){while(!completed&&active.length<limit&&next<requests.length)send(requests[next++]);finished();}
 function send(g){var x=new XMLHttpRequest(),settled=false;active.push(x);networkActive++;networkPeak=Math.max(networkPeak,networkActive);
 function settle(){if(settled)return false;settled=true;networkActive=Math.max(0,networkActive-1);var at=active.indexOf(x);if(at>=0)active.splice(at,1);return true;}
 function bad(){if(settle()&&!completed)error(new Error('Audio no disponible'));}
 try{x.open('GET',packPath(g.p),true);var binaryText=false;try{x.responseType='arraybuffer';}catch(e){}if(x.responseType!=='arraybuffer'&&x.overrideMimeType){x.overrideMimeType('text/plain; charset=x-user-defined');binaryText=true;}x.timeout=13000;x.setRequestHeader('Range','bytes='+g.start+'-'+(g.end-1));x.onload=function(){if(!settle()||completed)return;try{var data=x.response,base=g.start;if(binaryText){var raw=x.responseText,u=new Uint8Array(raw.length);for(var n=0;n<raw.length;n++)u[n]=raw.charCodeAt(n)&255;data=u.buffer;}if(!data)throw new Error('Audio vacío');if((x.status===200||x.status===0)&&data.byteLength===voiceIndex.sizes[g.p]){base=0;packBytes=lruSet(packCache,packOrder,String(g.p),data,4*1024*1024,packBytes);}else if(x.status!==206||data.byteLength!==g.end-g.start){throw new Error('Audio incompleto');}g.items.forEach(function(a){var b=sliceBytes(data,a.start-base,a.end-base);if(b.byteLength!==a.end-a.start)throw new Error('Audio truncado');result[a.i]=b;clipBytes=lruSet(clipCache,clipOrder,a.id,b,4*1024*1024,clipBytes);});pending--;pump();}catch(e){error(e);}};x.onerror=x.ontimeout=x.onabort=bad;x.send();}catch(e){bad();}}
 pump();return cancel;}
// Warm the shared index on the first gesture, without duplicate media requests.
function prefetchCues(){getIndex(function(){});}
function pumpEffects(){if(!fxContext||!prefs.effects||(TV&&job))return;var limit=TV?2:4;while(fxLoading<limit&&fxQueue.length)decodeEffect(fxQueue.shift());}
function decodeEffect(kind){fxLoading++;var x=new XMLHttpRequest(),done=false;function finishEffect(b){if(done)return;done=true;if(b)fxBuffers[kind]=b;fxLoading=Math.max(0,fxLoading-1);pumpEffects();}try{x.open('GET',sounds[kind].src,true);x.responseType='arraybuffer';x.timeout=12000;x.onload=function(){if(x.status!==200&&x.status!==0){finishEffect();return;}try{var p=fxContext.decodeAudioData(x.response,finishEffect,function(){finishEffect();});if(p&&p.catch)p.catch(function(){finishEffect();});}catch(e){finishEffect();}};x.onerror=x.ontimeout=function(){finishEffect();};x.send();}catch(e){finishEffect();}}
function initEffects(){if(!prefs.effects)return;try{if(!fxContext){var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;fxContext=voiceContext||new AC();voiceContext=null;fxQueue=Object.keys(sounds);}if(fxContext.state==='suspended'&&fxContext.resume){var r=fxContext.resume();if(r&&r.catch)r.catch(function(){});}pumpEffects();}catch(e){}}
function stopEffect(){if(fxSource){var source=fxSource;fxSource=null;try{source.onended=null;source.stop(0);source.disconnect();if(fxGain)fxGain.disconnect();}catch(e){}fxGain=null;effectKind=null;}if(currentEffect){try{currentEffect.pause();currentEffect.currentTime=0;}catch(e){}currentEffect=null;effectKind=null;}fxEngine=null;volume();}
function effect(kind){if(!prefs.effects||!unlocked||job||!sounds[kind]||kind==='ui')return false;stopEffect();var level=kind==='step' ? .27 : kind==='dice' ? .34 : kind.indexOf('wedge-')===0 ? .55 : .48;if(fxContext&&fxBuffers[kind]&&fxContext.state==='running'){try{var source=fxContext.createBufferSource(),gain=fxContext.createGain();source.buffer=fxBuffers[kind];gain.gain.value=level;source.connect(gain);gain.connect(fxContext.destination);fxSource=source;fxGain=gain;effectKind=kind;fxEngine='webaudio';volume();source.onended=function(){if(fxSource===source){fxSource=null;fxGain=null;effectKind=null;fxEngine=null;volume();try{source.disconnect();gain.disconnect();}catch(e){}}};source.start(0);effectCount++;return true;}catch(e){stopEffect();}}var a=sounds[kind];fxEngine='htmlaudio';currentEffect=a;effectKind=kind;volume();try{try{a.currentTime=0;}catch(e){}try{a.volume=level;}catch(e){}a.onended=function(){if(currentEffect===a){currentEffect=null;effectKind=null;fxEngine=null;volume();}};var p=a.play();if(p&&p.catch)p.catch(function(){if(currentEffect===a){currentEffect=null;effectKind=null;fxEngine=null;volume();}});effectCount++;return true;}catch(e){stopEffect();return false;}}
function celebrate(category){var c=typeof category==='number'?categories[category]:category;return categories.indexOf(c)>=0?effect('wedge-'+c):false;}
function stopUI(){if(uiSource){try{uiSource.onended=null;uiSource.stop(0);uiSource.disconnect();if(uiGain)uiGain.disconnect();}catch(e){}uiSource=null;uiGain=null;}var a=sounds.ui;if(uiPlaying&&a){try{a.pause();a.currentTime=0;}catch(e){}}uiPlaying=false;}
function uiClick(){if(!prefs.effects||!unlocked||!sounds.ui||(TV&&job))return;stopUI();if(fxContext&&fxBuffers.ui&&fxContext.state==='running'){try{var source=fxContext.createBufferSource(),gain=fxContext.createGain();source.buffer=fxBuffers.ui;gain.gain.value=.13;source.connect(gain);gain.connect(fxContext.destination);uiSource=source;uiGain=gain;uiPlaying=true;source.onended=function(){if(uiSource===source){uiSource=null;uiGain=null;uiPlaying=false;try{source.disconnect();gain.disconnect();}catch(e){}}};source.start(0);uiCount++;return;}catch(e){stopUI();}}var a=sounds.ui;try{try{a.currentTime=0;}catch(e){}try{a.volume=.13;}catch(e){}uiPlaying=true;a.onended=function(){uiPlaying=false;};var p=a.play();if(p&&p.catch)p.catch(function(){uiPlaying=false;});uiCount++;}catch(e){uiPlaying=false;}}
function buttonFeedback(e){var b=e.target;while(b&&b!==document&&String(b.tagName).toUpperCase()!=='BUTTON')b=b.parentNode;if(!b||b===document||b.disabled||b.getAttribute('aria-disabled')==='true')return;uiClick();}
function setEffects(on){prefs.effects=!!on;if(!prefs.effects){stopEffect();stopUI();}else initEffects();save();control();return prefs.effects;}
function toggleEffects(){return setEffects(!prefs.effects);}
function setCompatible(on){var old=TV;prefs.compatible=on===null?null:!!on;TV=prefs.compatible===null?AUTO_TV:prefs.compatible;voiceRate=TV?1:RATE;save();control();if(old!==TV){var wasSpeaking=!!job;silence(true);if(wasSpeaking)status('Modo de compatibilidad actualizado. Pulsa Repetir.');if(TV)Object.keys(sounds).forEach(function(k){sounds[k].preload='none';});unlock();}return TV;}
function toggleCompatible(){return setCompatible(!TV);}
function unlock(){initEffects();if(TV&&!fxContext&&!voiceContext&&prefs.voice){try{var AC=window.AudioContext||window.webkitAudioContext;if(AC)voiceContext=new AC();}catch(e){}}if(!unlocked){unlocked=true;if(prefs.voice)prefetchCues();}startMusic();}
function clearTimer(j){if(j&&j.timer){clearTimeout(j.timer);j.timer=null;}}
function release(j){if(!j)return;clearTimer(j);if(j.cancelLoad)j.cancelLoad();if(j.watch)clearInterval(j.watch);if(speech){speech.onended=null;speech.onerror=null;speech.onwaiting=null;speech.onstalled=null;speech.onplaying=null;}if(j.blobUrl){try{(window.URL||window.webkitURL).revokeObjectURL(j.blobUrl);}catch(e){}j.blobUrl=null;}}
function finish(id,msg){if(!job||job.id!==id)return;var j=job;job=null;release(j);status(msg||'');volume();startMusic();pumpEffects();if(j.done)j.done();}
function silence(notify){if(!job)return;var j=job;job=null;if(speech){speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}}release(j);status('');volume();startMusic();pumpEffects();if(notify&&j.done)j.done();}
function fail(id,text){if(!job||job.id!==id)return;var j=job;if(speech){speech.onended=null;speech.onerror=null;try{speech.pause();}catch(e){}}finish(id,text||'No se pudo cargar la voz natural. Pulsa Repetir.');}
function nativeFallback(j){if(job&&job.id===j.id)fail(j.id,'Voz natural no disponible. Pulsa Repetir para reintentar.');}
function asDataUri(parts,mime){var blocks=[];parts.forEach(function(p){var u=new Uint8Array(p);for(var i=0;i<u.length;i+=8192){blocks.push(String.fromCharCode.apply(null,u.subarray(i,Math.min(u.length,i+8192))));}});return 'data:'+mime+';base64,'+btoa(blocks.join(''));}
function joinParts(parts){var len=parts.reduce(function(n,p){return n+p.byteLength;},0),all=new Uint8Array(len),at=0;parts.forEach(function(p){all.set(new Uint8Array(p),at);at+=p.byteLength;});return all.buffer;}
function wavFromBuffer(buffer){var n=buffer.length,rate=buffer.sampleRate,pcm=new ArrayBuffer(44+n*2),v=new DataView(pcm),ch=buffer.getChannelData(0);function word(at,s){for(var i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));}word(0,'RIFF');v.setUint32(4,36+n*2,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,n*2,true);for(var k=0;k<n;k++){var x=Math.max(-1,Math.min(1,ch[k]));v.setInt16(44+k*2,x<0?x*32768:x*32767,true);}return pcm;}
function preparePlayback(j,parts){if(!job||job.id!==j.id)return;clearTimer(j);var ctx=fxContext||voiceContext;if(!TV||!ctx||!ctx.decodeAudioData||!window.Blob||!(window.URL||window.webkitURL)||!(window.URL||window.webkitURL).createObjectURL||parts.reduce(function(n,p){return n+p.byteLength;},0)>240000){playParts(j,parts,false,'audio/mpeg');return;}if(lastPcm&&lastPcmKey===lastKey){playParts(j,[lastPcm],false,'audio/wav',parts);return;}j.engine='decoding-neural';status('Preparando voz para TV…');var settled=false;function bad(){if(settled)return;settled=true;if(job&&job.id===j.id)playParts(j,parts,false,'audio/mpeg');}function ready(buffer){if(settled)return;settled=true;if(!job||job.id!==j.id)return;try{if(!buffer||!buffer.length||buffer.length*2>4000000)throw new Error('PCM vacío o demasiado grande');var pcm=wavFromBuffer(buffer);lastPcm=pcm;lastPcmKey=lastKey;playParts(j,[pcm],false,'audio/wav',parts);}catch(e){playParts(j,parts,false,'audio/mpeg');}}j.timer=setTimeout(bad,5000);try{var p=ctx.decodeAudioData(joinParts(parts),ready,bad);if(p&&p.catch)p.catch(bad);}catch(e){bad();}}
function playParts(j,parts,forceData,mime,mp3Fallback,rateOverride){if(!job||job.id!==j.id)return;clearTimer(j);if(j.watch){clearInterval(j.watch);j.watch=null;}if(!speech){fail(j.id);return;}if(j.blobUrl){try{(window.URL||window.webkitURL).revokeObjectURL(j.blobUrl);}catch(e){}j.blobUrl=null;}mime=mime||'audio/mpeg';var src;try{if(!forceData&&window.Blob&&(window.URL||window.webkitURL)&&(window.URL||window.webkitURL).createObjectURL){j.blobUrl=(window.URL||window.webkitURL).createObjectURL(new Blob(parts,{type:mime}));src=j.blobUrl;}else{src=asDataUri(parts,mime);forceData=true;}}catch(e){if(!forceData){playParts(j,parts,true,mime,mp3Fallback,rateOverride);return;}if(mp3Fallback){playParts(j,mp3Fallback,false,'audio/mpeg',null,1);return;}nativeFallback(j);return;}
 j.engine='neural';j.playback=forceData?'data':'blob';lastPlayback=j.playback;lastFormat=mime;status('🔊 Narrando…');var rate=rateOverride||voiceRate,retried=false,lastProgress=-1,lastAdvance=Date.now();
 function retry(){if(!job||job.id!==j.id||retried)return;retried=true;speech.onended=null;speech.onerror=null;speech.onwaiting=null;speech.onstalled=null;speech.onplaying=null;try{speech.pause();}catch(e){}if(rate!==1){playParts(j,parts,forceData,mime,mp3Fallback,1);return;}if(mp3Fallback){playParts(j,mp3Fallback,false,'audio/mpeg',null,1);return;}if(!forceData){playParts(j,parts,true,mime,null,1);return;}nativeFallback(j);}
 try{speech.onended=function(){finish(j.id);};speech.onerror=retry;speech.onplaying=function(){lastAdvance=Date.now();};speech.src=src;speech.preload='auto';speech.volume=.86;try{speech.preservesPitch=rate!==1;speech.webkitPreservesPitch=rate!==1;speech.mozPreservesPitch=rate!==1;speech.defaultPlaybackRate=rate;speech.playbackRate=rate;}catch(e){}var pr=speech.play();if(pr&&pr.catch)pr.catch(retry);j.watch=setInterval(function(){if(!job||job.id!==j.id)return;var now=Date.now(),pos=speech.currentTime||0;if(pos>lastProgress+.06){lastProgress=pos;lastAdvance=now;}else if(now-lastAdvance>6000)retry();},1000);j.timer=setTimeout(function(){if(job&&job.id===j.id)fail(j.id,'Narración terminada.');},Math.min(90000,14000+j.text.length*260));}catch(e){retry();}}
function begin(q,text,done){silence(false);stopEffect();if(!prefs.voice||!text)return false;unlock();var j={id:++serial,text:String(text),done:done||null,engine:'loading-neural',timer:null,blobUrl:null,plan:null};job=j;if(TV){stopUI();if(music)try{music.pause();}catch(e){}}volume();status('Preparando voz natural…');
 if(!q){nativeFallback(j);return !!job;}
 var key=keyFor(q);if(lastKey===key&&lastParts){try{j.plan=resolvePlan(q);}catch(e){}preparePlayback(j,lastParts);return !!job;}
 j.timer=setTimeout(function(){if(job&&job.id===j.id)nativeFallback(j);},25000);
 getIndex(function(err){if(!job||job.id!==j.id||j.engine!=='loading-neural')return;if(err){nativeFallback(j);return;}try{j.plan=resolvePlan(q);}catch(e){nativeFallback(j);return;}j.cancelLoad=loadClips(j.plan,function(e,parts){if(!job||job.id!==j.id||j.engine!=='loading-neural')return;if(e){nativeFallback(j);return;}lastKey=key;lastParts=parts;lastPcm=null;lastPcmKey=null;preparePlayback(j,parts);});});return !!job;}
function formatQuestion(q){lastQuestion=q;lastText=q.q+' Opciones. '+q.o.map(function(o,i){return ['A','B','C','D'][i]+'. '+o+'.';}).join(' ');return lastText;}
function speakQuestion(q,done){return begin(q,formatQuestion(q),done);}
function speak(text,done){return begin(text===lastText?lastQuestion:null,text,done);}
function setVoice(on,emit){prefs.voice=!!on;if(!prefs.voice)silence(true);else{unlock();prefetchCues();}save();control();if(emit!==false){try{document.dispatchEvent(new CustomEvent('trivial-voice-change',{detail:prefs.voice}));}catch(e){}}}
var mt=byId('musicToggle'),vt=byId('voiceToggle'),ft=byId('effectsToggle'),ct=byId('compatibilityToggle');if(ct)ct.addEventListener('click',toggleCompatible);if(ft)ft.addEventListener('click',toggleEffects);if(mt)mt.addEventListener('click',function(){prefs.music=!prefs.music;if(prefs.music){unlock();startMusic();}else if(music)music.pause();save();control();});if(vt)vt.addEventListener('click',function(){setVoice(!prefs.voice,true);});var mn=byId('musicNext');if(mn)mn.addEventListener('click',function(){if(!prefs.music||!music)return;musicErrors=0;selectMusic();unlock();startMusic();});
Array.prototype.forEach.call(document.querySelectorAll('[data-music-style]'),function(button){button.addEventListener('click',function(){var style=button.getAttribute('data-music-style'),styles=activeStyles.slice(),at=styles.indexOf(style);if(at>=0)styles.splice(at,1);else styles.push(style);setMusicStyles(styles);});});
var allStyles=byId('musicAllStyles');if(allStyles)allStyles.addEventListener('click',function(){setMusicStyles(styleKeys);});
document.addEventListener('click',unlock,true);document.addEventListener('click',buttonFeedback,true);document.addEventListener('keydown',unlock,true);document.addEventListener('touchstart',unlock,true);
control();volume();
window.GameAudio={setCompatible:setCompatible,compatibilityEnabled:function(){return TV;},toggleCompatible:toggleCompatible,celebrate:celebrate,effect:effect,effectsEnabled:function(){return prefs.effects;},setEffects:setEffects,toggleEffects:toggleEffects,speak:speak,speakQuestion:speakQuestion,stop:silence,formatQuestion:formatQuestion,setVoice:setVoice,enabled:function(){return prefs.voice;},settings:function(){return {voice:prefs.voice,music:prefs.music,effects:prefs.effects,compatible:prefs.compatible,compatibilityEnabled:TV};},diagnostics:function(){return {engine:job&&job.engine,active:!!job,neuralReady:!!voiceIndex,cache:!!lastParts,clipCount:voiceIndex?voiceIndex.clips.length:0,musicPlaying:!!music&&!music.paused,musicTrack:musicTrack,musicTrackCount:musicTracks.length,musicStyle:styleOf[musicTrack]||null,musicStyles:activeStyles.slice(),musicEligibleCount:eligibleTracks().length,musicRemaining:musicBag.length,musicChanges:musicChanges,ducked:!!job,plan:job&&job.plan,playback:lastPlayback,effectKind:effectKind,effectPlaying:!!fxSource||!!currentEffect&&!currentEffect.paused,effectEngine:fxEngine,effectsDecoded:Object.keys(fxBuffers).length,effectCount:effectCount,uiCount:uiCount,uiPlaying:uiPlaying,narrationRate:speech?speech.playbackRate:voiceRate,tvCompatibility:TV,narrationFormat:lastFormat,voiceRequests:networkActive,voiceRequestPeak:networkPeak};}};
})();
