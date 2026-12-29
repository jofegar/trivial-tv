const assert=require('node:assert/strict');
const B=require('../board.js');
assert.equal(B.nodes.length,73);assert.equal(B.nodes.filter(n=>n.type==='hq').length,6);
assert.equal(B.nodes.filter(n=>n.type==='bonus').length,12);assert.equal(B.edges[B.center].length,6);
for(let start=0;start<B.nodes.length;start++)for(let dice=1;dice<=6;dice++){
 const dest=B.reachable(start,dice);
 assert(dest.length>0);
 assert.equal(new Set(dest.map(d=>d.id)).size,dest.length);
 for(const d of dest){assert.equal(d.path.length,dice+1);assert.equal(d.path[0],start);assert.equal(d.path.at(-1),d.id);assert.notEqual(d.id,start);for(let i=1;i<d.path.length;i++){assert(B.edges[d.path[i-1]].includes(d.path[i]));if(i>1)assert.notEqual(d.path[i],d.path[i-2]);}}
}
console.log('OK: 73 casillas, 6 radios, 6 cuarteles, 12 bonus y todas las 438 combinaciones de tiradas desde cada casilla.');
