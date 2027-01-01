/* Balanced selection with a browser-wide, persistent question cycle.
   IDs never repeat in a category until its entire bank is exhausted.
   The recent window also prevents boring topic/date runs across matches. */
(function(root,factory){var v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaVariety=v;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
var HISTORY_KEY='trivial-tv-question-history-v1',RECENT=72,cache=typeof WeakMap==='function'?new WeakMap():null;
var SPECIAL_SCI={fisico:true,cientifico:true,elementos:true,especie:true,simbolo:true,atomico:true},SPECIAL_DEP={deportista:true,tenista:true,futbolista:true,futbol:true,piloto:true};
function dateOption(o){return /^\s*(?:\d{3,4}(?:\s*(?:a\.?\s*C\.?|d\.?\s*C\.?))?|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de\s+\d{3,4})\s*$/i.test(o);}
function isDate(q){
 if(cache&&cache.has(q))return cache.get(q);
 var t=String(q.q||''),yes=/\b(?:qu[eé]|cu[aá]l(?:es)?)\s+(?:de\s+estos?\s+)?(?:año(?:s)?|fecha(?:s)?|siglo(?:s)?|d[eé]cada(?:s)?)\b/i.test(t)||(/\bcu[aá]ndo\b/i.test(t)&&Array.isArray(q.o)&&q.o.length>0&&q.o.every(dateOption));
 if(cache)cache.set(q,yes);return yes;
}
function visual(q,pictures){return !!(q.visual||(pictures&&pictures[q.id]));}
function kind(q,pictures){return isDate(q)?'date':visual(q,pictures)?'visual':'text';}
function special(q,category){return category==='sci'?!!SPECIAL_SCI[q.topic]:category==='dep'?!!SPECIAL_DEP[q.topic]:false;}
var randomWord=typeof Uint32Array==='function'?new Uint32Array(1):null;
function entropy(){
 // Independent, strongly randomized draws even across fresh browser profiles.
 // Old TVs may lack Web Crypto, so retain the native random fallback.
 try{if(randomWord&&typeof globalThis!=='undefined'&&globalThis.crypto&&globalThis.crypto.getRandomValues){globalThis.crypto.getRandomValues(randomWord);return randomWord[0]/4294967296;}}catch(e){}
 try{if(randomWord&&typeof window!=='undefined'&&window.crypto&&window.crypto.getRandomValues){window.crypto.getRandomValues(randomWord);return randomWord[0]/4294967296;}}catch(e){}
 return Math.random();
}
function pick(rows,priorUsed,recent,category,pictures,rand){
 rand=rand||entropy;recent=Array.isArray(recent)?recent:[];var used=(priorUsed||[]).slice(),seen=new Set(used),available=rows.filter(function(q){return !seen.has(q.id);});
 if(!available.length){
  available=rows.slice();used=[];
  // A fresh cycle must not immediately repeat the last few questions.
  var last=new Set(recent.filter(function(r){return r.category===category;}).slice(-12).map(function(r){return r.id;}));
  var fresh=available.filter(function(q){return !last.has(q.id);});if(fresh.length)available=fresh;
 }
 if(!available.length)throw Error('Categoría vacía');
 // Prioritize general, real-world science. Technical nomenclature, atomic
 // numbers and scientists' biographies remain available, but at most one
 // specialist question in four picks of science or sport while general content exists.
 if(category==='sci'||category==='dep'){
  var specialRows=available.filter(function(q){return special(q,category);}),generalRows=available.filter(function(q){return !special(q,category);});
  var specialistRecent=recent.filter(function(r){return r.category===category;}).slice(-3).some(function(r){return r.special===true||special(r,category);});
  if(generalRows.length&&specialRows.length){var dateBlocked=recent.slice(-3).some(function(r){return r.kind==='date';})&&specialRows.every(isDate)&&generalRows.some(function(q){return !isDate(q);});available=(specialistRecent||dateBlocked||rand()<.82)?generalRows:specialRows;}
 }
 var dates=available.filter(isDate),nonDates=available.filter(function(q){return !isDate(q);}),images=nonDates.filter(function(q){return visual(q,pictures);}),plain=nonDates.filter(function(q){return !visual(q,pictures);});
 var dateRecent=recent.slice(-3).some(function(r){return r.kind==='date';}),imageRecent=recent.slice(-2).some(function(r){return r.kind==='visual';}),pool;
 if(!nonDates.length)pool=dates;
 else if(dates.length&&!dateRecent&&rand()<.13)pool=dates;
 else if(images.length&&(!plain.length||(!imageRecent&&rand()<Math.min(.22,images.length/nonDates.length*2))))pool=images;
 else pool=plain.length?plain:nonDates;
 // The former uniform-topic lottery gave a topic with one question exactly
 // the same odds as a topic with hundreds. This inflated cross-browser repeats
 // when everyone started from an empty history. Sample nearly proportional to
 // bank size, with a SOFT penalty for the last two topics, never force a tiny bucket.
 var recentTopics=recent.filter(function(r){return r.category===category;}).slice(-2).map(function(r){return r.topic;});
 var groups=Object.create(null);pool.forEach(function(q){var t=q.topic||'general';(groups[t]||(groups[t]=[])).push(q);});
 var weights=pool.map(function(q){var t=q.topic||'general',repeat=recentTopics.indexOf(t)>=0?.45:1,extra=(category!=='sci'&&category!=='dep'&&/^extra[-_]/.test(q.id))?1.15:1;return repeat*extra/Math.pow(groups[t].length,.15);});
 var total=weights.reduce(function(a,b){return a+b;},0),ticket=rand()*total,k=0;
 while(k<pool.length-1&&ticket>=weights[k]){ticket-=weights[k];k++;}
 var q=pool[k];
 used.push(q.id);return {question:q,used:used,recent:recent.concat([{id:q.id,category:category,topic:q.topic||'general',kind:kind(q,pictures),special:special(q,category)}]).slice(-RECENT)};
}
function validHistory(raw){return !!(raw&&raw.version===1&&raw.used&&typeof raw.used==='object'&&!Array.isArray(raw.used));}
function initHistory(bank,raw,legacy){
 var h={version:1,used:{},recent:[]},valid=validHistory(raw),source=valid?raw:legacy||{},dict=source.used||{};
 Object.keys(bank).forEach(function(c){
  var ids=new Set(bank[c].map(function(q){return q.id;})),a=Array.isArray(dict[c])?dict[c]:[];
  h.used[c]=Array.from(new Set(a.filter(function(id){return typeof id==='string'&&ids.has(id);})));
  // Import the visible question if an older game had not yet written used[].
  if(!valid&&legacy&&legacy.question&&ids.has(legacy.question.id)&&h.used[c].indexOf(legacy.question.id)<0)h.used[c].push(legacy.question.id);
 });
 var r=valid?source.recent:source.variety;
 if(Array.isArray(r))h.recent=r.filter(function(x){return x&&Object.prototype.hasOwnProperty.call(bank,x.category)&&typeof x.topic==='string'&&['date','visual','text'].indexOf(x.kind)>=0;}).slice(-RECENT).map(function(x){return {id:typeof x.id==='string'?x.id:null,category:x.category,topic:x.topic,kind:x.kind,special:!!x.special};});
 return h;
}
function draw(history,rows,category,pictures,rand){
 var p=pick(rows,history.used[category]||[],history.recent,category,pictures,rand);
 history.used[category]=p.used;history.recent=p.recent;return p.question;
}
return {pick:pick,isDate:isDate,kind:kind,special:special,initHistory:initHistory,draw:draw,HISTORY_KEY:HISTORY_KEY};
});
