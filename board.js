/* Original graph board: forty-two outer squares, six five-square spokes and hub. */
(function(root,factory){var v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaBoard=v;})(this,function(){
'use strict';
var N=42,CENTER=72,nodes=[],edges=[];
function add(x,y,type,cat){var id=nodes.length;nodes.push({id:id,x:x,y:y,type:type,cat:cat});edges.push([]);return id;}
function link(a,b){if(edges[a].indexOf(b)<0)edges[a].push(b);if(edges[b].indexOf(a)<0)edges[b].push(a);}
for(var i=0;i<N;i++){var deg=i*Math.PI*2/N-Math.PI/2,sector=Math.floor(i/7),off=i%7;add(50+44*Math.cos(deg),50+44*Math.sin(deg),off===0?'hq':(off===2||off===5?'bonus':'category'),(sector+off)%6);}
for(i=0;i<N;i++)link(i,(i+1)%N);
for(var s=0;s<6;s++){var angle=s*Math.PI/3-Math.PI/2,prev=s*7;for(var k=0;k<5;k++){var radius=36-k*6.2,id=add(50+radius*Math.cos(angle),50+radius*Math.sin(angle),'category',(s+k+1)%6);link(prev,id);prev=id;}}
add(50,50,'center',-1);
for(s=0;s<6;s++)link(42+5*s+4,CENTER);
function reachable(start,dice){var result={},paths=[];function dfs(id,previous,remaining,path){if(remaining===0){if(id!==start&&!result[id])result[id]=path.slice();return;}edges[id].forEach(function(to){if(to!==previous){path.push(to);dfs(to,id,remaining-1,path);path.pop();}});}dfs(start,-1,dice,[start]);Object.keys(result).forEach(function(id){paths.push({id:+id,path:result[id]});});return paths.sort(function(a,b){return a.id-b.id;});}
return{nodes:nodes,edges:edges,center:CENTER,reachable:reachable};
});
