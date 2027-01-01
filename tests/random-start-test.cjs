const assert=require('node:assert/strict'), V=require('../variety.js'), fs=require('node:fs');
const base=require('../data/questions.json'), extra=require('../data/extra-questions.json'), pictures=JSON.parse(fs.readFileSync(require('node:path').resolve(__dirname,'../data/pictures.js'),'utf8').trim().split(/window\.TRIVIA_PICTURES\s*=\s*/)[1].replace(/;$/,''));
const bank=Object.fromEntries(Object.keys(base).map(c=>[c,base[c].concat(extra[c]||[])]));
for(const c of Object.keys(bank)){
 let seed=12345678,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
 const first=new Map();
 for(let i=0;i<500;i++){
  const h=V.initHistory(bank,null,null),q=V.draw(h,bank[c],c,pictures,rand);
  first.set(q.id,(first.get(q.id)||0)+1);
 }
 const peak=Math.max(...first.values());
 assert(peak<=12,c+' same question overrepresented at fresh start: '+peak);
 if(c!=='his')assert(first.size>=375,c+' too few distinct fresh starts: '+first.size);
 else assert(first.size>=160,'history non-date pool too restricted');
 console.log(c,first.size,'different first questions out of 500 independent starts; most frequent',peak);
}
