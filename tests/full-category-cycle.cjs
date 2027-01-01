const assert=require('node:assert/strict'),V=require('../variety.js'),{performance}=require('node:perf_hooks');
const base=require('../data/questions.json'),extra=require('../data/extra-questions.json');
const bank=Object.fromEntries(Object.keys(base).map(c=>[c,base[c].concat(extra[c]||[])]));
let seed=43;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
for(const c of Object.keys(bank)){
 let h=V.initHistory(bank,null,null), seen=new Set(),times=[];
 for(let i=0;i<bank[c].length;i++){
  const start=performance.now();const q=V.draw(h,bank[c],c,{},rng);
  assert(!seen.has(q.id),'Repeated before category exhausted: '+q.id);seen.add(q.id);
  const saved=JSON.stringify(h);times.push(performance.now()-start);
  if(i%73===0)h=V.initHistory(bank,JSON.parse(saved),null);
 }
 assert.equal(seen.size,bank[c].length);
 const last=h.recent.slice(-12).map(r=>r.id);
 const next=V.draw(h,bank[c],c,{},rng);
 assert(!last.includes(next.id),'cycle boundary repeats recent question');
 assert.equal(h.used[c].length,1);
 times.sort((a,b)=>a-b);
 console.log(c,seen.size,'unique questions, p95',times[Math.ceil(times.length*.95)-1].toFixed(3),'ms, no immediate repeat across cycle boundary');
}
