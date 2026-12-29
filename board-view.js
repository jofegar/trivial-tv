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
function shade(hex,k){var n=parseInt(hex.slice(1),16);return '#'+[n>>16,n>>8&255,n&255].map(function(v){return ('0'+Math.max(0,Math.min(255,Math.round(v*k))).toString(16)).slice(-2);}).join('');}
function tileShape(n){
 var a=Math.atan2(n.y-50,n.x-50),r={x:Math.cos(a),y:Math.sin(a)},t={x:-r.y,y:r.x};
 var rd=n.id<42?(n.type==='hq'?4.75:3.85):2.78,td=n.id<42?(n.type==='hq'?3.06:2.86):3.05;
 var pts=[[-rd,-td],[rd,-td],[rd,td],[-rd,td]].map(function(v){return project(n.x+r.x*v[0]+t.x*v[1],n.y+r.y*v[0]+t.y*v[1]);});
 return roundPath(pts,.16);
}
function pieSlice(cx,cy,rx,ry,i){
 var a=-Math.PI/2+i*Math.PI/3,b=a+Math.PI/3;
 return 'M'+cx+','+cy+' L'+pt({x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)})+' A'+rx+','+ry+' 0 0 1 '+pt({x:cx+rx*Math.cos(b),y:cy+ry*Math.sin(b)})+'Z';
}
function tokenColor(i,colors){return colors[i]||'#fff';}
function tokenGraphic(id,name,index,pieces,cats,color,isActive,point){
 var pie=Array.from({length:6},function(_,i){return '<path d="'+pieSlice(0,-7,14.4,10.6,i)+'" fill="'+(pieces.indexOf(i)>=0?cats[i].color:'#263850')+'" stroke="#b7c8e3" stroke-width=".55"/>';}).join('');
 return '<g class="board-token '+(isActive?'active-token':'')+'" id="board-token-'+id+'" data-token="'+id+'" transform="translate('+pt(point)+')" aria-label="'+esc(name)+'"><title>'+esc(name)+'</title>'+
 '<ellipse class="token-lift-shadow" cy="8" rx="26" ry="12" fill="#060a14" opacity=".8"/>'+
 (isActive?'<ellipse class="token-active-ring" cy="1" rx="30" ry="18" stroke="'+color+'" stroke-width="2.6" fill="none" opacity=".85"/>':'')+
 '<ellipse cy="3" rx="24" ry="15" fill="'+shade(color,.47)+'" stroke="#111a24" stroke-width="2"/>'+
 '<ellipse cy="-6" rx="24" ry="15" fill="'+color+'" stroke="#f1fbff" stroke-width="2"/>'+
 '<ellipse cy="-6" rx="19" ry="12" fill="#18253a" stroke="#eef8ff" stroke-width="1.5"/>'+pie+
 '<circle cy="-7" r="4.3" fill="#f3f5ff" stroke="#1b2b40" stroke-width=".8"/>'+
 '<g transform="translate(22,-21)"><circle r="10" fill="'+color+'" stroke="#f0f7ff" stroke-width="1.7"/><text y="3.6" text-anchor="middle" fill="#101726" font-size="12" font-weight="900">'+(index+1)+'</text></g></g>';
}
function defs(cats){
 var list=cats.map(function(c,i){return '<linearGradient id="tile-'+i+'" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0" stop-color="'+shade(c.color,1.3)+'"/><stop offset=".18" stop-color="'+c.color+'"/><stop offset="1" stop-color="'+shade(c.color,.65)+'"/></linearGradient>';}).join('');
 return '<defs>'+list+
 '<radialGradient id="board-table" cx="48%" cy="34%" r="66%"><stop offset="0" stop-color="#294761"/><stop offset=".55" stop-color="#142941"/><stop offset="1" stop-color="#0a1525"/></radialGradient>'+
 '<radialGradient id="board-floor" cx="50%" cy="60%" r="68%"><stop offset="0" stop-color="#193c56"/><stop offset=".56" stop-color="#101c33"/><stop offset="1" stop-color="#080e1a"/></radialGradient>'+
 '<linearGradient id="tile-special" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e7f2ff"/><stop offset=".4" stop-color="#a1b9d1"/><stop offset="1" stop-color="#516581"/></linearGradient>'+
 '<linearGradient id="board-track" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#67829c"/><stop offset=".5" stop-color="#192d45"/><stop offset="1" stop-color="#37536c"/></linearGradient>'+
 '</defs>';
}
function render(B,cats,colors,state,routeText){
 var targets=state.stage==='choose'?state.destinations.map(function(x){return x.id;}):[],edge=[],lines=[],groups={};
 // Underlay: neon studio lighting, full circular outer ring and six connected spoke tracks.
 B.edges.forEach(function(adj,i){adj.forEach(function(j){if(j>i){var a=project(B.nodes[i].x,B.nodes[i].y),b=project(B.nodes[j].x,B.nodes[j].y);edge.push('M'+pt(a)+'L'+pt(b));}});});
 var floor='';
 for(var x=0;x<=W;x+=110)floor+='<path d="M'+x+',760 L'+(CX+(x-CX)*.27)+',55" stroke="#5c86aa" stroke-width="1" opacity=".065"/>';
 for(var y=120;y<H;y+=70)floor+='<path d="M0,'+y+'H1240" stroke="#5c86aa" stroke-width="1" opacity=".06"/>';
 var center=project(50,50);
 var centerShape='<g class="node center'+(targets.indexOf(B.center)>=0?' target':'')+'" data-node="'+B.center+'"><title>Centro</title><ellipse cx="'+center.x+'" cy="'+(center.y+12)+'" rx="78" ry="51" fill="#122639" stroke="#07111d" stroke-width="3"/><ellipse cx="'+center.x+'" cy="'+center.y+'" rx="78" ry="51" fill="#c6def2" stroke="#56d7e8" stroke-width="4"/><ellipse cx="'+center.x+'" cy="'+center.y+'" rx="66" ry="43" fill="#16293f" stroke="#fff9df" stroke-width="2"/>'+cats.map(function(c,i){return '<path d="'+pieSlice(center.x,center.y,59,39,i)+'" fill="'+c.color+'" stroke="#112235" stroke-width="2"/>';}).join('')+'<ellipse cx="'+center.x+'" cy="'+center.y+'" rx="23" ry="16" fill="#14253d" stroke="#edf9ff" stroke-width="2"/><text x="'+center.x+'" y="'+(center.y+6)+'" text-anchor="middle" fill="#fff3cf" font-size="16" font-weight="900">✦</text></g>';
 var tiles=B.nodes.filter(function(n){return n.type!=='center';}).sort(function(a,b){return a.y-b.y;}).map(function(n){
  var c=n.cat<0?'#dce4ef':cats[n.cat].color,v=state.mode==='clear'?state.visited[n.id]:0,target=targets.indexOf(n.id),path=tileShape(n),pr=project(n.x,n.y),special=n.type==='bonus',hq=n.type==='hq',fill=v===1?'#73879a':v===-1?'#364350':special?'url(#tile-special)':'url(#tile-'+n.cat+')',edgeColor=special?'#e7f1ff':hq?'#fff5cd':shade(c,1.15),icon=v===1?'✓':v===-1?'×':hq?'★':special?(state.mode==='friends'?'?':'↻'):'';
  return '<g data-node="'+n.id+'" class="node '+n.type+(target>=0?' target':'')+(v===1?' cleared':v===-1?' failed':'')+'"><title>'+esc(routeText(n))+'</title>'+
  '<path d="'+path+'" transform="translate(0 8)" fill="'+(v?'#243745':special?'#324d6b':shade(c,.42))+'" stroke="#091324" stroke-width="2.2"/>'+
  '<path class="tile-face" d="'+path+'" fill="'+fill+'" stroke="'+edgeColor+'" stroke-width="'+(hq?3.3:1.75)+'"/>'+
  '<path d="'+path+'" fill="none" stroke="#ffffff" stroke-width=".8" opacity=".45"/>'+
  (target>=0?'<path class="tile-target-halo" d="'+path+'" fill="none" stroke="#fffef0" stroke-width="4"/><g transform="translate('+pt(pr)+')"><circle r="13.8" fill="#0c1b33" stroke="#fff5c5" stroke-width="2.1"/><text class="target-number" y="5" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="900">'+(target+1)+'</text></g>':icon?'<text class="tile-icon" x="'+fixed(pr.x)+'" y="'+fixed(pr.y+6)+'" text-anchor="middle" fill="'+(v?'#e7f2ff':hq?'#fff8d6':'#142a3c')+'" stroke="'+(hq?'#524323':'none')+'" stroke-width=".6" font-size="'+(hq?23:20)+'" font-weight="900">'+icon+'</text>':'')+'</g>';
 }).join('');
 if(targets.indexOf(B.center)>=0)centerShape+='<g class="center-badge" transform="translate('+pt(center)+')"><circle r="15" fill="#13243a" stroke="#fff5cd" stroke-width="3"/><text class="target-number" y="5" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">'+(targets.indexOf(B.center)+1)+'</text></g>';
 var players=state.mode==='friends'?[{id:'shared',index:state.turn,pos:state.shared,name:state.players[state.turn].name,pieces:state.players[state.turn].pieces}]:state.players.map(function(p,i){return {id:i,index:i,pos:p.pos,name:p.name,pieces:p.pieces};});
 players.forEach(function(p){(groups[p.pos]||(groups[p.pos]=[])).push(p);});
 var tokens=players.map(function(p){var group=groups[p.pos],i=group.indexOf(p),n=B.nodes[p.pos]||B.nodes[B.center],loc=project(n.x,n.y),col=group.length===1?0:(i%3-(Math.min(group.length,3)-1)/2)*21,row=group.length<4?0:(Math.floor(i/3)-.5)*22;loc.x+=col;loc.y+=row;return tokenGraphic(p.id,p.name,p.index,p.pieces,cats,tokenColor(p.index,colors),p.index===state.turn,loc);}).join('');
 return '<div class="wheel board-scene"><div id="board-camera" class="camera-world" data-scale="1.000"><svg class="stage-svg board-art" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Tablero de seis categorías con 73 casillas y fichas">'+defs(cats)+
 '<rect width="1240" height="760" rx="20" fill="url(#board-floor)"/>'+floor+
 '<path d="'+ring(49.7)+'" transform="translate(0 17)" fill="#080f1d" stroke="#273c5b" stroke-width="19"/>'+
 '<path d="'+ring(49.1)+'" fill="url(#board-table)" stroke="#694ec1" stroke-width="5"/>'+
 '<path d="'+ring(48.35)+'" fill="none" stroke="#623eb4" stroke-width="9" opacity=".22"/><path d="'+ring(48.35)+'" fill="none" stroke="#c3a9ff" stroke-width="2.7"/>'+
 '<path d="'+ring(47.05)+'" fill="none" stroke="#21cff2" stroke-width="10" opacity=".16"/><path d="'+ring(47.05)+'" fill="none" stroke="#5ee3fb" stroke-width="2.5"/>'+
 '<path d="'+ring(38.45)+'" fill="none" stroke="#426681" stroke-width="1.7" opacity=".75"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="#071321" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="url(#board-track)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>'+tiles+centerShape+
 '<path id="board-route-preview" d="" fill="none" stroke="#ffffff" stroke-width="8" stroke-dasharray="14 12" opacity=".87" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>'+
 '</svg><svg class="stage-svg token-layer" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+
 '<path id="board-route-progress" d="" fill="none" stroke="#ffdc72" stroke-width="10" opacity=".82" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/><g id="board-tokens">'+tokens+'</g></svg></div><div class="camera-label" id="cameraLabel" aria-live="polite"></div><button id="zoomBoard" class="secondary studio-zoom" type="button" aria-pressed="false">⌕ Ver ficha de cerca</button></div>';
}
function pathD(B,ids){return ids&&ids.length?'M'+ids.map(function(id){var n=B.nodes[id];return n?pt(project(n.x,n.y)):'';}).join('L'):'';}
function preview(el,B,path){var p=el&&el.querySelector('#board-route-preview');if(p)p.setAttribute('d',pathD(B,path));}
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
 el._routeCamera=routeCamera(points);el.classList.add('is-moving');if(previewEl)previewEl.setAttribute('d',pathD(B,path));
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
