const assert=require('node:assert/strict'), V=require('../variety.js'), fs=require('node:fs'),path=require('node:path');
const base=require('../data/questions.json'), extra=require('../data/extra-questions.json'), picturesPath=path.resolve(__dirname,'../data/pictures.js');
const pics=JSON.parse(fs.readFileSync(picturesPath,'utf8').trim().split(/window\.TRIVIA_PICTURES\s*=\s*/)[1].replace(/;$/,''));
const cats=Object.keys(base),bank=Object.fromEntries(cats.map(c=>[c,base[c].concat(extra[c]||[])]));
let seed=12345678;function rand(){seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;}
let summary={};
for(const c of cats){
 let recent=[],used=[],dates=0,visual=0,newQ=0,all=[];
 for(let i=0;i<60;i++){
  const p=V.pick(bank[c],used,recent,c,pics,rand),q=p.question,type=V.kind(q,pics);assert(!used.includes(q.id));if(type==='date'){dates++;assert(!recent.slice(-3).some(r=>r.kind==='date'),c+' excessive dates');}if(type==='visual')visual++;if(q.id.startsWith('extra-'))newQ++;used=p.used;recent=p.recent;all.push(q.id);
 }
 assert.equal(new Set(all).size,60);assert(dates<=14,c+' date quota '+dates);summary[c]={dates,visual,newQ};
}
assert(summary.his.newQ>=46,'history too date heavy: '+JSON.stringify(summary.his));assert(summary.art.visual>=8,'not enough image questions: '+JSON.stringify(summary.art));
const tiny=[{id:'one',q:'¿En qué año ocurrió?',o:['1900','1901','1902','1903'],topic:'dates'},{id:'two',q:'¿Cuál?',o:['A','B','C','D'],topic:'other'}];
let s=V.pick(tiny,['one'],[], 'his',{},rand);assert.equal(s.question.id,'two');s=V.pick(tiny,s.used,s.recent,'his',{},rand);assert.equal(s.used.length,1);
for(const c of ['sci','dep']){
 const specialistTopic=c==='sci'?'especie':'tenista',generalTopic='general-variado';
 const rows=Array.from({length:80},(_,i)=>({id:c+i,q:'Pregunta '+i,o:['A','B','C','D'],topic:i<60?generalTopic:specialistTopic}));
 let rec=[],used=[],specials=0;
 for(let i=0;i<60;i++){let p=V.pick(rows,used,rec,c,{},()=>.95);if(V.special(p.question,c)){assert(!rec.filter(r=>r.category===c).slice(-3).some(r=>r.special));specials++;}rec=p.recent;used=p.used;}
 assert(specials<=15,'Too many specialist facts '+c);assert.equal(new Set(used).size,60);
}
console.log('OK: 360 unused balanced questions; dates spaced, pictures/new facts sampled, exhaustion resets.',summary);
