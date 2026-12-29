/* Balanced question selection. Original audited bank and supplemental facts keep
   their stable IDs. Dates are limited without sacrificing eventual coverage. */
(function(root,factory){var v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaVariety=v;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
function isDate(q){return /¿(?:En|De|Desde|Hasta) qué (?:año|fecha|siglo|década)/i.test(q.q)||(/^¿Cuándo/i.test(q.q)&&q.o.every(function(o){return /^\s*\d{3,4}(?:\s*(?:a\.?\s*C\.?|d\.?\s*C\.?))?\s*$/.test(o);}));}
function visual(q,pictures){return !!(q.visual||(pictures&&pictures[q.id]));}
function kind(q,pictures){return isDate(q)?'date':visual(q,pictures)?'visual':'text';}
function pick(rows,priorUsed,recent,category,pictures,rand){
 rand=rand||Math.random;recent=Array.isArray(recent)?recent:[];var used=(priorUsed||[]).slice(),seen=new Set(used),available=rows.filter(function(q){return !seen.has(q.id);});
 if(!available.length){available=rows.slice();used=[];}
 if(!available.length)throw Error('Categoría vacía');
 var dates=available.filter(function(q){return isDate(q);}),nonDates=available.filter(function(q){return !isDate(q);}),images=nonDates.filter(function(q){return visual(q,pictures);}),plain=nonDates.filter(function(q){return !visual(q,pictures);});
 var dateRecent=recent.slice(-3).some(function(r){return r.kind==='date';}),imageRecent=recent.slice(-2).some(function(r){return r.kind==='visual';}),pool;
 // At most one date within four picks whenever a non-date remains available.
 // A ~13% date chance keeps history chronological sometimes, rather than always.
 if(!nonDates.length)pool=dates;
 else if(dates.length&&!dateRecent&&rand()<.13)pool=dates;
 else if(images.length&&(!plain.length||(!imageRecent&&rand()<.34)))pool=images;
 else pool=plain.length?plain:nonDates;
 // Avoid the last two topics in this category when alternatives exist.
 var recentTopics=recent.filter(function(r){return r.category===category;}).slice(-2).map(function(r){return r.topic;});
 var diverse=pool.filter(function(q){return recentTopics.indexOf(q.topic||'general')<0;});if(diverse.length)pool=diverse;
 // Give substantive new content a chance even against thousands of old rows.
 var extra=pool.filter(function(q){return /^extra[-_]/.test(q.id);}),old=pool.filter(function(q){return !/^extra[-_]/.test(q.id);});
 if(extra.length&&old.length)pool=rand()<.5?extra:old;
 // Choose a topic first, then an unused question at random within it.
 var groups={};pool.forEach(function(q){var t=q.topic||'general';(groups[t]||(groups[t]=[])).push(q);});
 var keys=Object.keys(groups),group=groups[keys[Math.min(keys.length-1,Math.floor(rand()*keys.length))]],q=group[Math.min(group.length-1,Math.floor(rand()*group.length))];
 used.push(q.id);return {question:q,used:used,recent:recent.concat([{category:category,topic:q.topic||'general',kind:kind(q,pictures)}]).slice(-18)};
}
return {pick:pick,isDate:isDate,kind:kind};
});
