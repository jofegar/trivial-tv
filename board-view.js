/* Original living-room virtual game board, rendered in SVG on a perspective plane.
   Logical paths/adjacency are kept in board.js. No WebGL or external artwork. */
(function(root,factory){var v=factory(root);if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaBoardView=v;})(typeof window!=='undefined'?window:globalThis,function(win){
'use strict';
var W=1240,H=760,CX=620,CY=375,CLOSE_SCALE=2.5,frame=null,sequence=0;
function esc(s){return String(s).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];});}
function fixed(v){return Math.round(v*10)/10;}
function project(x,y){return {x:CX+(x-50)*11.65*(.86+.003*y),y:CY+(y-50)*6.85};}
function pt(p){return fixed(p.x)+','+fixed(p.y);}
function mix(a,b,t){return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}
function roundPath(points,curve){
 var d='';points.forEach(function(p,i){var prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length],a=mix(p,prev,curve),b=mix(p,next,curve);d+=(i?'L':'M')+pt(a)+' Q'+pt(p)+' '+pt(b)+' ';});return d+'Z';
}
function ring(radius){var p=[];for(var i=0;i<120;i++){var a=2*Math.PI*i/120;p.push(project(50+radius*Math.cos(a),50+radius*Math.sin(a)));}return 'M'+p.map(pt).join('L')+'Z';}
// A soft toy-table palette. Retain the category hues, but mix the highlights
// with cream so the board reads like a set of tactile candies rather than lights.
function blend(hex,other,t){
 var a=parseInt(hex.slice(1),16),b=parseInt(other.slice(1),16);
 return '#'+[16,8,0].map(function(shift){return ('0'+Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t).toString(16)).slice(-2);}).join('');
}
function tilePoints(n){
 var a=Math.atan2(n.y-50,n.x-50),r={x:Math.cos(a),y:Math.sin(a)},t={x:-r.y,y:r.x};
 var rd=n.id<42?(n.type==='hq'?4.75:3.85):2.78,td=n.id<42?(n.type==='hq'?3.06:2.86):3.05;
 return [[-rd,-td],[rd,-td],[rd,td],[-rd,td]].map(function(v){return project(n.x+r.x*v[0]+t.x*v[1],n.y+r.y*v[0]+t.y*v[1]);});
}
function tileShape(n){return roundPath(tilePoints(n),.29);}
function hull(points){
 var sorted=points.slice().sort(function(a,b){return a.x-b.x||a.y-b.y;});
 function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
 function half(list){var out=[];list.forEach(function(p){while(out.length>1&&cross(out[out.length-2],out[out.length-1],p)<=0)out.pop();out.push(p);});return out.slice(0,-1);}
 return half(sorted).concat(half(sorted.reverse()));
}
// A convex extrusion from the ground to the elevated face: not just a
// transform/outline. The sides of each available destination are visible.
function riser(n,lift){var p=tilePoints(n);return roundPath(hull(p.map(function(v){return{x:v.x,y:v.y-lift};}).concat(p.map(function(v){return{x:v.x,y:v.y+8};}))),.18);}
function pieSlice(cx,cy,rx,ry,i){
 var a=-Math.PI/2+i*Math.PI/3,b=a+Math.PI/3;
 return 'M'+cx+','+cy+' L'+pt({x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)})+' A'+rx+','+ry+' 0 0 1 '+pt({x:cx+rx*Math.cos(b),y:cy+ry*Math.sin(b)})+'Z';
}
function star(cx,cy,r){var a=[];for(var i=0;i<10;i++){var ang=-Math.PI/2+i*Math.PI/5,v=i%2?r*.46:r;a.push({x:cx+Math.cos(ang)*v,y:cy+Math.sin(ang)*v});}return 'M'+a.map(pt).join('L')+'Z';}
function glyph(i,x,y,size,color){
 // Vector symbols stay readable on older TV browsers and in a phone overview.
 var shapes=[
  '<circle r="7"/><path d="M-7 0H7M-5 -4H5M-5 4H5"/><ellipse rx="3" ry="7"/>',
  '<path d="M-6 -7H6M-6 7H6M-5 -7C-5 -2 5 2 5 7M5 -7C5 -2 -5 2 -5 7"/>',
  '<path d="M0 -4Q-4 -8 -7 -5V5Q-4 3 0 7Q4 3 7 5V-5Q4 -8 0 -4V7"/>',
  '<path d="M-6 5Q-9 -5 7 -7Q9 8 -6 5ZM-7 7L5 -5"/>',
  '<path d="'+star(0,0,8)+'"/>',
  '<path d="M1 -8L-6 1H-1L-2 8L7 -2H1Z"/>'
 ];
 return '<g transform="translate('+fixed(x)+' '+fixed(y)+') scale('+(size/16).toFixed(3)+')" fill="none" stroke="'+color+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".8">'+(shapes[i]||'')+'</g>';
}
function tokenColor(i,colors){return colors[i]||'#fff';}
function tokenGraphic(id,name,index,pieces,cats,color,isActive,point){
 var rim=blend(color,'#fffaed',.24),body=blend(color,'#61496a',.25),pie=Array.from({length:6},function(_,i){return '<path d="'+pieSlice(0,-10,17,11,i)+'" fill="'+(pieces.indexOf(i)>=0?cats[i].color:'#e0d9e3')+'" stroke="#8f789a" stroke-width=".65"/>';}).join('');
 return '<g class="board-token '+(isActive?'active-token':'')+'" id="board-token-'+id+'" data-token="'+id+'" transform="translate('+pt(point)+')" aria-label="'+esc(name)+'"><title>'+esc(name)+'</title>'+
 '<ellipse class="token-lift-shadow" cy="12" rx="29" ry="10" fill="#6a4378" opacity=".25"/>'+
 (isActive?'<ellipse class="token-active-ring" cy="1" rx="33" ry="21" stroke="#fff9de" stroke-width="5" fill="none" opacity="1"/><ellipse cy="1" rx="33" ry="21" stroke="#9c71ae" stroke-width="2.1" stroke-dasharray="4.5 4.5" fill="none"/>':'')+
 '<path d="M-26 -9A26 15 0 0 1 26 -9L26 6A26 15 0 0 1 -26 6Z" fill="'+body+'" stroke="#67496e" stroke-width="2"/>'+
 '<ellipse cy="-9" rx="26" ry="15.5" fill="'+rim+'" stroke="#fffdf3" stroke-width="2.4"/>'+
 '<ellipse cy="-10" rx="20" ry="13" fill="#fff9e9" stroke="#886e92" stroke-width="1.6"/>'+pie+
 '<circle cy="-10" r="4.2" fill="#fff9e9" stroke="#886e92" stroke-width=".9"/>'+
 // Friendly little face on the curved front of the toy; it never covers a wedge.
 '<g class="token-face"><ellipse cx="-8" cy="7" rx="2.2" ry="2.8" fill="#48354f"/><ellipse cx="8" cy="7" rx="2.2" ry="2.8" fill="#48354f"/><ellipse cx="-13" cy="10" rx="3.3" ry="1.5" fill="#f3a5ab" opacity=".9"/><ellipse cx="13" cy="10" rx="3.3" ry="1.5" fill="#f3a5ab" opacity=".9"/><path d="M-4.5 10Q0 14 4.5 10" fill="none" stroke="#48354f" stroke-width="1.9" stroke-linecap="round"/></g>'+
 '<g transform="translate(23,-22)"><circle cy="1.5" r="10.8" fill="#74547d" opacity=".5"/><circle r="10.8" fill="#fff9e9" stroke="'+body+'" stroke-width="2.3"/><text y="4.2" text-anchor="middle" fill="#513758" font-size="12.5" font-weight="900">'+(index+1)+'</text></g></g>';
}
function defs(cats){
 var list=cats.map(function(c,i){return '<linearGradient id="tile-'+i+'" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0" stop-color="'+blend(c.color,'#fff9e9',.48)+'"/><stop offset=".50" stop-color="'+blend(c.color,'#fff9e9',.18)+'"/><stop offset="1" stop-color="'+blend(c.color,'#e5c4db',.26)+'"/></linearGradient>';}).join('');
 return '<defs>'+list+
 '<radialGradient id="board-table" cx="47%" cy="28%" r="74%"><stop offset="0" stop-color="#fffaf0"/><stop offset=".59" stop-color="#f6eee6"/><stop offset="1" stop-color="#e7d9ed"/></radialGradient>'+
 '<radialGradient id="board-floor" cx="50%" cy="43%" r="76%"><stop offset="0" stop-color="#b6a0c9"/><stop offset=".62" stop-color="#9f88b6"/><stop offset="1" stop-color="#806a96"/></radialGradient>'+
 '<linearGradient id="tile-special" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#fffdf4"/><stop offset=".5" stop-color="#eee4f3"/><stop offset="1" stop-color="#d5c6e8"/></linearGradient>'+
 '<linearGradient id="board-track" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#ded0e6"/><stop offset="1" stop-color="#d1bfdc"/></linearGradient>'+
 '<pattern id="felt-dot" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="1.1" fill="#fff9f3" opacity=".1"/><circle cx="20" cy="20" r=".8" fill="#523b67" opacity=".12"/></pattern>'+
 '</defs>';
}
function badge(point,num,hq){
 return '<g class="tile-badge" pointer-events="none" transform="translate('+pt(point)+')"><circle cy="2.5" r="15.7" fill="#694d75" opacity=".26"/><circle r="15.7" fill="#fff9e7" stroke="'+(hq?'#b47936':'#825895')+'" stroke-width="2.3"/><circle r="12.6" fill="#fffdf8" stroke="#ebddeb" stroke-width="1"/><text class="target-number" y="5.6" text-anchor="middle" fill="#56365e" font-size="18" font-weight="900">'+num+'</text></g>';
}
function centerRiser(point,lift){
 var x=point.x,y=point.y,rx=80,ry=50,top=y-lift,bot=y+10;
 return 'M'+(x-rx)+' '+top+' A'+rx+' '+ry+' 0 0 1 '+(x+rx)+' '+top+' L'+(x+rx)+' '+bot+' A'+rx+' '+ry+' 0 0 1 '+(x-rx)+' '+bot+'Z';
}
function centerGraphic(B,cats,targets){
 var n=B.nodes[B.center],center=project(n.x,n.y),target=targets.indexOf(B.center),lift=target>=0?16:2,active=target>=0?29:lift;
 var base='<g class="node center'+(target>=0?' target':'')+'" data-node="'+B.center+'" data-lift="'+lift+'" data-base-lift="'+lift+'" data-active-lift="'+active+'"><title>Centro</title><ellipse cx="'+center.x+'" cy="'+(center.y+15)+'" rx="87" ry="49" fill="#97729f" opacity=".26"/>'+
 '<path class="tile-riser" d="'+centerRiser(center,lift)+'" data-rest-d="'+centerRiser(center,lift)+'" data-focus-d="'+centerRiser(center,active)+'" fill="#ab8cb7" stroke="#a280ad" stroke-width="2.5"/>'+
 '<g class="tile-pillow" transform="translate(0 '+(-lift)+')"><ellipse class="tile-face" cx="'+center.x+'" cy="'+center.y+'" rx="80" ry="50" fill="#fff9eb" stroke="#b99ac9" stroke-width="3"/><ellipse cx="'+center.x+'" cy="'+center.y+'" rx="68" ry="42" fill="#fffdf4" stroke="#dab8db" stroke-width="2"/>'+
 cats.map(function(c,i){return '<path d="'+pieSlice(center.x,center.y,60,37,i)+'" fill="'+blend(c.color,'#fff9ed',.25)+'" stroke="#fffaf1" stroke-width="2.2"/>';}).join('')+
 '<ellipse cx="'+center.x+'" cy="'+center.y+'" rx="18" ry="14" fill="#fff9e7" stroke="#b894c0" stroke-width="1.8"/><path d="'+star(center.x,center.y,10)+'" fill="#bc8dcc" stroke="#9767ac" stroke-width="1.2"/>';
 if(target>=0)base+=badge(center,target+1,true);
 return base+'</g></g>';
}
function tileGraphic(n,cats,targets,state,routeText){
 var c=n.cat<0?'#eadcf1':cats[n.cat].color,v=state.mode==='clear'?state.visited[n.id]:0,target=targets.indexOf(n.id),path=tileShape(n),pr=project(n.x,n.y),special=n.type==='bonus',hq=n.type==='hq',
  lift=target>=0?16:1,active=target>=0?29:lift,fill=v===1?'#e1dae5':v===-1?'#c5bacc':special?'url(#tile-special)':'url(#tile-'+n.cat+')',side=v?'#b3a5bf':special?'#b49bc7':blend(c,'#765579',.4),ink=v?'#726a7d':special?'#795888':blend(c,'#51315d',.73),outline=hq?'#b58a57':blend(c,'#96769c',.48);
 var shadow='<path class="tile-shadow" d="'+path+'" transform="translate(0 11)" fill="#b08bb8" stroke="#b08bb8" stroke-width="4" opacity=".35"/>';
 // The broad white highlight and colored side wall make every pill look softly molded.
 var restWall=riser(n,lift),wallAttrs=target>=0?' data-rest-d="'+restWall+'" data-focus-d="'+riser(n,active)+'"':'';
 var sideWall='<path class="tile-riser" d="'+restWall+'"'+wallAttrs+' fill="'+side+'" stroke="'+blend(side,'#725677',.2)+'" stroke-width="1.8"/>';
 var face='<g class="tile-pillow" transform="translate(0 '+(-lift)+')"><path class="tile-face" d="'+path+'" fill="'+fill+'" stroke="'+outline+'" stroke-width="'+(hq?3:1.55)+'"/><path d="'+path+'" fill="none" stroke="#fffdf5" stroke-width="'+(hq?1.8:1.4)+'" opacity=".9"/>';
 if(target>=0)face+='<path class="tile-target-halo" pointer-events="none" d="'+path+'" fill="none" stroke="#fff9eb" stroke-width="3.2"/>'+badge(pr,target+1,hq);
 else if(v)face+='<text x="'+pr.x+'" y="'+(pr.y+6)+'" text-anchor="middle" fill="'+ink+'" font-size="19" font-weight="900">'+(v===1?'✓':'×')+'</text>';
 else if(hq)face+='<path d="'+star(pr.x,pr.y,14)+'" fill="#fff9db" stroke="#936338" stroke-width="1.4"/>';
 else if(special)face+='<text x="'+pr.x+'" y="'+(pr.y+7)+'" text-anchor="middle" fill="'+ink+'" font-size="22" font-weight="900">'+(state.mode==='friends'?'?':'↻')+'</text>';
 else face+=glyph(n.cat,pr.x,pr.y,15.5,ink);
 return '<g data-node="'+n.id+'" class="node '+n.type+(target>=0?' target':'')+(v===1?' cleared':v===-1?' failed':'')+'" data-lift="'+lift+'" data-base-lift="'+lift+'" data-active-lift="'+active+'"><title>'+esc(routeText(n))+'</title>'+shadow+sideWall+face+'</g></g>';
}
function render(B,cats,colors,state,routeText){
 var targets=state.stage==='choose'?state.destinations.map(function(x){return x.id;}):[],edge=[],groups={};
 B.edges.forEach(function(adj,i){adj.forEach(function(j){if(j>i){var a=project(B.nodes[i].x,B.nodes[i].y),b=project(B.nodes[j].x,B.nodes[j].y);edge.push('M'+pt(a)+'L'+pt(b));}});});
 var floor='<rect width="'+W+'" height="'+H+'" fill="url(#felt-dot)"/>';
 [[55,70,12],[1177,68,11],[55,688,9],[1180,685,13],[104,96,5],[1134,101,5],[103,662,5],[1136,654,6]].forEach(function(a){floor+='<path d="'+star(a[0],a[1],a[2])+'" fill="#fff4e5" opacity=".56"/>';});
 var tiles=B.nodes.filter(function(n){return n.type!=='center';}).sort(function(a,b){return a.y-b.y;}),normal=tiles.filter(function(n){return targets.indexOf(n.id)<0;}).map(function(n){return tileGraphic(n,cats,targets,state,routeText);}).join(''),raised=tiles.filter(function(n){return targets.indexOf(n.id)>=0;}).map(function(n){return tileGraphic(n,cats,targets,state,routeText);}).join(''),centerShape=centerGraphic(B,cats,targets);
 if(targets.indexOf(B.center)>=0)raised+=centerShape;else normal+=centerShape;
 var players=state.mode==='friends'?[{id:'shared',index:state.turn,pos:state.shared,name:state.players[state.turn].name,pieces:state.players[state.turn].pieces}]:state.players.map(function(p,i){return {id:i,index:i,pos:p.pos,name:p.name,pieces:p.pieces};});
 players.forEach(function(p){(groups[p.pos]||(groups[p.pos]=[])).push(p);});
 var tokens=players.slice().sort(function(a,b){return Number(a.index===state.turn)-Number(b.index===state.turn);}).map(function(p){var group=groups[p.pos],i=group.indexOf(p),n=B.nodes[p.pos]||B.nodes[B.center],loc=project(n.x,n.y),col=group.length===1?0:(i%3-(Math.min(group.length,3)-1)/2)*21,row=group.length<4?0:(Math.floor(i/3)-.5)*22;loc.x+=col;loc.y+=row;return tokenGraphic(p.id,p.name,p.index,p.pieces,cats,tokenColor(p.index,colors),p.index===state.turn,loc);}).join('');
 return '<div class="wheel board-scene"><div id="board-camera" class="camera-world" data-scale="1.000"><svg class="stage-svg board-art" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Tablero de seis categorías con 73 casillas y fichas">'+defs(cats)+
 '<rect width="1240" height="760" rx="20" fill="url(#board-floor)"/>'+floor+
 // An upholstered, layered board: a warm shadow, deep lilac cake-like side,
 // mint rim and ivory playing surface. No filters or animated lighting.
 '<path d="'+ring(49.5)+'" transform="translate(0 26)" fill="#51395e" stroke="#51395e" stroke-width="18" opacity=".27"/>'+
 '<path d="'+ring(49.5)+'" transform="translate(0 16)" fill="#b292c0" stroke="#9475a5" stroke-width="6"/>'+
 '<path d="'+ring(49.1)+'" fill="url(#board-table)" stroke="#d3c3e3" stroke-width="12"/>'+
 '<path d="'+ring(48.10)+'" fill="none" stroke="#fff9e9" stroke-width="7"/>'+
 '<path d="'+ring(47.0)+'" fill="none" stroke="#aedfc9" stroke-width="5"/>'+
 '<path d="'+ring(46.1)+'" fill="none" stroke="#fffaf0" stroke-width="2.5"/>'+
 '<path d="'+ring(38.1)+'" fill="none" stroke="#cdb6d6" stroke-width="2" opacity=".45"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="#cbb4d3" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="#fff9ef" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="url(#board-track)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>'+normal+
 '<path id="board-route-preview-under" d="" fill="none" stroke="#fffaf1" stroke-width="12" stroke-dasharray="14 12" opacity=".95" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>'+
 '<path id="board-route-preview" d="" fill="none" stroke="#9166ad" stroke-width="7" stroke-dasharray="14 12" opacity=".92" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>'+raised+
 '</svg><svg class="stage-svg token-layer" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+
 '<path id="board-route-progress" d="" fill="none" stroke="#e69b4d" stroke-width="9" opacity=".95" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/><g id="board-tokens">'+tokens+'</g></svg></div><div class="camera-label" id="cameraLabel" aria-live="polite"></div><button id="zoomBoard" class="secondary studio-zoom" type="button" aria-pressed="false">⌕ Ver ficha de cerca</button></div>';
}
function pathD(B,ids){return ids&&ids.length?'M'+ids.map(function(id){var n=B.nodes[id];return n?pt(project(n.x,n.y)):'';}).join('L'):'';}
function setRoute(el,d){if(!el)return;['#board-route-preview-under','#board-route-preview'].forEach(function(id){var p=el.querySelector(id);if(p)p.setAttribute('d',d);});}
function raiseTarget(n,focus){
 if(!n)return;
 var lift=focus?n.dataset.activeLift:n.dataset.baseLift,pillow=n.querySelector('.tile-pillow'),wall=n.querySelector('.tile-riser');
 n.classList.toggle('selected-target',!!focus);n.dataset.lift=lift;n.dataset.selected=String(!!focus);
 if(pillow)pillow.setAttribute('transform','translate(0 '+(-Number(lift))+')');
 if(wall){var d=wall.getAttribute(focus?'data-focus-d':'data-rest-d');if(d)wall.setAttribute('d',d);}
 // The selected medallion changes rim color as well as physically rising.
 var medallion=n.querySelector('.tile-badge circle:nth-child(2)');
 if(medallion)medallion.setAttribute('stroke',focus?'#a84484':n.classList.contains('hq')||n.classList.contains('center')?'#b47936':'#825895');
}
function preview(el,B,path){
 if(!el)return;setRoute(el,pathD(B,path));
 var id=path&&path.length?path[path.length-1]:null,old=el.querySelector('.node.target.selected-target'),next=id==null?null:el.querySelector('.node.target[data-node="'+id+'"]');
 if(old!==next){raiseTarget(old,false);raiseTarget(next,true);}
}
function cameraFor(point,scale){
 if(scale<=1.001)return {x:0,y:0,scale:1};
 return {x:W/2-point.x*scale,y:H/2-point.y*scale,scale:scale};
}
// Frame the entire upcoming route once. A stationary camera is easier to follow
// than a 3x camera that pans with every hop, and the TV only composites one zoom.
function routeCamera(points){
 var xs=points.map(function(p){return p.x;}),ys=points.map(function(p){return p.y;});
 var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
 var scale=Math.min(CLOSE_SCALE,W/(x1-x0+190),H/(y1-y0+160));
 return cameraFor({x:(x0+x1)/2,y:(y0+y1)/2},Math.max(1,scale));
}
function applyCamera(el,camera){
 var g=el.querySelector('#board-camera');if(!g)return;
 g.style.transform='translate3d('+(camera.x/W*100).toFixed(3)+'%, '+(camera.y/H*100).toFixed(3)+'%, 0) scale('+camera.scale.toFixed(3)+')';
 g.dataset.scale=camera.scale.toFixed(3);
}
function cameraAtToken(el,B,pos){
 var token=el.querySelector('.active-token'),match=token&&token.getAttribute('transform').match(/translate\(([\d.-]+)[, ]+([\d.-]+)\)/);
 var n=B.nodes[pos]||B.nodes[B.center];return match?{x:+match[1],y:+match[2]}:project(n.x,n.y);
}
function zoom(el,B,pos,on){if(!el)return;applyCamera(el,on?(el._routeCamera||cameraFor(cameraAtToken(el,B,pos),CLOSE_SCALE)):cameraFor({},1));el.classList.toggle('zoomed',!!on);}
function cancel(){sequence++;if(frame!=null){win.cancelAnimationFrame(frame);frame=null;}}
function animate(el,B,path,tokenId,opts,done){
 cancel();var serial=sequence,token=el&&el.querySelector('#board-token-'+tokenId),label=el&&el.querySelector('#cameraLabel');
 if(!el||!token||!path||path.length<2||!win.requestAnimationFrame){done();return;}
 var points=path.map(function(id){var n=B.nodes[id];return project(n.x,n.y);}),startPos=token.getAttribute('transform').match(/translate\(([\d.-]+)[, ]+([\d.-]+)\)/);
 if(startPos)points[0]={x:+startPos[1],y:+startPos[2]};
 var duration=opts.teleport?620:Math.max(300,(opts.stepMs||330)),lead=380,hold=520,start=null,stepStart=null,landed=0,lastPaint=-Infinity,holdStart=null,progress=el.querySelector('#board-route-progress'),previewEl=el.querySelector('#board-route-preview');
 var systemReduced=!!(win.matchMedia&&win.matchMedia('(prefers-reduced-motion: reduce)').matches);
 el._routeCamera=routeCamera(points);el.classList.add('is-moving');if(previewEl)setRoute(el,pathD(B,path));
 function reduced(){return systemReduced||!!(opts.reduced&&opts.reduced());}
 function report(){if(label)label.textContent=opts.name+(opts.teleport?' · Teletransporte':' · '+landed+' / '+(path.length-1)+' casillas');el.dataset.step=String(landed);}
 function putToken(p){token.setAttribute('transform','translate('+fixed(p.x)+' '+fixed(p.y)+')');}
 report();
 function step(now){
  if(serial!==sequence)return;if(!el.isConnected&&typeof el.isConnected!=='undefined'){cancel();return;}
  if(start==null){start=now;zoom(el,B,path[0],!opts.follow||opts.follow());}
  if(now-start<lead){frame=win.requestAnimationFrame(step);return;}
  if(holdStart!==null){if(now-holdStart>=hold){frame=null;el.classList.remove('is-moving');delete el._routeCamera;done();return;}}
  else{
   if(stepStart===null)stepStart=now;
   var t=Math.min(1,(now-stepStart)/duration);
   if(t===1){
    // Commit one landing, then trigger its sound. Never skip landings even
    // when the TV drops frames; no burst of delayed audio or overlapping steps.
    landed++;putToken(points[landed]);if(progress)progress.setAttribute('d',pathD(B,path.slice(0,landed+1)));
    report();if(opts.onStep)opts.onStep(landed,path[landed]);stepStart=null;lastPaint=now;
    if(landed===points.length-1)holdStart=now;
   }else if(!reduced()&&now-lastPaint>=32){
    var eased=t*t*(3-2*t);putToken(mix(points[landed],points[landed+1],eased));lastPaint=now;
   }
  }
  frame=win.requestAnimationFrame(step);
 }
 frame=win.requestAnimationFrame(step);
}
return {render:render,project:project,preview:preview,zoom:zoom,animate:animate,cancel:cancel};
});
