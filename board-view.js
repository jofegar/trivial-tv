/* Original living-room virtual game board, rendered in SVG on a perspective plane.
   Logical paths/adjacency are kept in board.js. No WebGL or external artwork. */
(function(root,factory){var v=factory(root);if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaBoardView=v;})(typeof window!=='undefined'?window:globalThis,function(win){
'use strict';
var W=1240,H=760,CX=620,CY=375,BOARD_UNIT=6.65,CLOSE_SCALE=2.8,frame=null,sequence=0;
var Themes=win.TriviaThemes||(typeof module==='object'&&module.exports?require('./themes.js'):null);
function esc(s){return String(s).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];});}
function fixed(v){return Math.round(v*10)/10;}
// Orthographic near-overhead board: identical X/Y units preserve its circular
// shape. Depth comes from the molded edges, raised squares and shadows, not
// horizontal distortion or an asymmetric perspective projection.
function project(x,y){return {x:CX+(x-50)*BOARD_UNIT,y:CY+(y-50)*BOARD_UNIT};}
function pt(p){return fixed(p.x)+','+fixed(p.y);}
function mix(a,b,t){return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}
function roundPath(points,curve){
 var d='';points.forEach(function(p,i){var prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length],a=mix(p,prev,curve),b=mix(p,next,curve);d+=(i?'L':'M')+pt(a)+' Q'+pt(p)+' '+pt(b)+' ';});return d+'Z';
}
function ring(radius){var p=[];for(var i=0;i<120;i++){var a=2*Math.PI*i/120;p.push(project(50+radius*Math.cos(a),50+radius*Math.sin(a)));}return 'M'+p.map(pt).join('L')+'Z';}
// Midnight studio materials: jewel-tone categories, muted metal rims and
// soft slate highlights; no large light surfaces or harsh neon.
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
function tokenGraphic(id,name,index,pieces,cats,color,isActive,point,theme,p){
 theme=Themes.tokenId(theme);var mascot=Themes.tokenArt(theme,color,index);
 var rim=blend(color,'#d7e1ef',.10),body=blend(color,'#28334b',.34),pie=Array.from({length:6},function(_,i){return '<path d="'+pieSlice(0,-10,17,11,i)+'" fill="'+(pieces.indexOf(i)>=0?cats[i].color:'#47556e')+'" stroke="#8391a9" stroke-width=".65"/>';}).join('');
 return '<g class="board-token '+(isActive?'active-token':'')+'" id="board-token-'+id+'" data-token="'+id+'" data-token-theme="'+theme+'" transform="translate('+pt(point)+')" aria-label="'+esc(name)+'"><title>'+esc(name)+'</title>'+
 '<g class="token-body" transform="scale('+(isActive?1.23:1.10)+')"><ellipse class="token-lift-shadow" cy="12" rx="29" ry="10" fill="#070c17" opacity=".55"/>'+
 (isActive?'<ellipse class="token-active-ring" cy="1" rx="33" ry="21" stroke="'+p.metal+'" stroke-width="4" fill="none" opacity="1"/><ellipse cy="1" rx="33" ry="21" stroke="'+p.focus+'" stroke-width="1.7" stroke-dasharray="4.5 4.5" fill="none"/>':'')+
 '<path d="M-26 -9A26 15 0 0 1 26 -9L26 6A26 15 0 0 1 -26 6Z" fill="'+body+'" stroke="#17233c" stroke-width="2"/>'+
 (mascot?'<g class="token-figure" transform="translate(-23 -66) scale(.72)">'+mascot+'</g>':'')+
 '<ellipse cy="-9" rx="26" ry="15.5" fill="'+rim+'" stroke="#c5d0df" stroke-width="1.8"/>'+
 '<ellipse cy="-10" rx="20" ry="13" fill="#28364d" stroke="#a2afbf" stroke-width="1.6"/>'+pie+
 '<circle cy="-10" r="4.2" fill="#28364d" stroke="#a2afbf" stroke-width=".9"/>'+
 // Friendly little face on the curved front of the toy; it never covers a wedge.
 (mascot?'':'<g class="token-face"><ellipse cx="-8" cy="7" rx="2.2" ry="2.8" fill="#17233c"/><ellipse cx="8" cy="7" rx="2.2" ry="2.8" fill="#17233c"/><ellipse cx="-13" cy="10" rx="3.3" ry="1.5" fill="#d88996" opacity=".86"/><ellipse cx="13" cy="10" rx="3.3" ry="1.5" fill="#d88996" opacity=".86"/><path d="M-4.5 10Q0 14 4.5 10" fill="none" stroke="#17233c" stroke-width="1.9" stroke-linecap="round"/></g>')+
 '<g transform="translate(23,'+(mascot?'2':'-22')+')"><circle cy="1.5" r="10.8" fill="#0b1222" opacity=".7"/><circle r="10.8" fill="#19263c" stroke="'+rim+'" stroke-width="2.3"/><text y="4.2" text-anchor="middle" fill="#f3dfb2" font-size="14" font-weight="900">'+(index+1)+'</text></g></g></g>';
}
function defs(cats,p){
 var list=cats.map(function(c,i){return '<linearGradient id="tile-'+i+'" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0" stop-color="'+blend(c.color,p.tileLight,.18)+'"/><stop offset=".50" stop-color="'+blend(c.color,p.tileMid,.23)+'"/><stop offset="1" stop-color="'+blend(c.color,p.tileDark,.37)+'"/></linearGradient>';}).join('');
 return '<defs>'+list+
 '<radialGradient id="board-table" cx="47%" cy="28%" r="74%"><stop offset="0" stop-color="'+p.table[0]+'"/><stop offset=".59" stop-color="'+p.table[1]+'"/><stop offset="1" stop-color="'+p.table[2]+'"/></radialGradient>'+
 '<radialGradient id="board-floor" cx="50%" cy="43%" r="76%"><stop offset="0" stop-color="'+p.floor[0]+'"/><stop offset=".62" stop-color="'+p.floor[1]+'"/><stop offset="1" stop-color="'+p.floor[2]+'"/></radialGradient>'+
 '<linearGradient id="tile-special" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="'+p.special[0]+'"/><stop offset=".5" stop-color="'+p.special[1]+'"/><stop offset="1" stop-color="'+p.special[2]+'"/></linearGradient>'+
 '<linearGradient id="board-track" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="'+p.track[2]+'"/><stop offset="1" stop-color="'+p.track[3]+'"/></linearGradient>'+
 '<pattern id="felt-dot" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="1.1" fill="'+p.dot+'" opacity=".09"/><circle cx="20" cy="20" r=".8" fill="'+p.shadow+'" opacity=".15"/></pattern>'+
 '</defs>';
}
function badge(point,num,hq,p,compact){
 var r=compact?15:17,inner=compact?12:14,base=hq?p.metal:p.badgeRim;
 return '<g class="tile-badge" pointer-events="none" transform="translate('+pt(point)+')" data-rest-stroke="'+base+'" data-focus-stroke="'+p.focus+'"><circle cy="2.5" r="'+r+'" fill="'+p.shadow+'" opacity=".65"/><circle r="'+r+'" fill="'+p.badge+'" stroke="'+base+'" stroke-width="2.3"/><circle r="'+inner+'" fill="'+p.badgeInner+'" stroke="'+p.badgeRim+'" stroke-width="1"/><text class="target-number" y="5.6" text-anchor="middle" fill="#f4e3ba" font-size="21" font-weight="900">'+num+'</text></g>';
}
// A real prize wedge, with its own raised metallic rim and curved pie-chip
// silhouette. It remains visible even while the tile is a numbered target.
function wedgeEmblem(point,color,p){
 return '<g class="tile-hq-emblem" pointer-events="none" transform="translate('+pt(point)+')"><ellipse cy="2" rx="21.5" ry="16.5" fill="'+p.shadow+'" opacity=".6"/><ellipse rx="21.5" ry="16.5" fill="'+p.badge+'" stroke="'+p.metal+'" stroke-width="2.3"/><ellipse rx="17.8" ry="13" fill="'+p.badgeInner+'" stroke="'+p.badgeRim+'" stroke-width=".8"/><path d="M-14 -7Q0 -17 14 -7L0 12Z" transform="translate(0 2)" fill="'+p.shadow+'" stroke="'+p.shadow+'" stroke-width="2.7" stroke-linejoin="round"/><path d="M-14 -7Q0 -17 14 -7L0 12Z" fill="'+blend(color,'#f4d8a0',.12)+'" stroke="#f4dfaa" stroke-width="1.7" stroke-linejoin="round"/><path d="M-10 -7Q0 -13 10 -7" fill="none" stroke="#fff5d8" opacity=".63" stroke-width="1.2" stroke-linecap="round"/></g>';
}
function centerRiser(point,lift){
 var x=point.x,y=point.y,rx=55,ry=55,top=y-lift,bot=y+10;
 return 'M'+(x-rx)+' '+top+' A'+rx+' '+ry+' 0 0 1 '+(x+rx)+' '+top+' L'+(x+rx)+' '+bot+' A'+rx+' '+ry+' 0 0 1 '+(x-rx)+' '+bot+'Z';
}
function centerGraphic(B,cats,targets,p){
 var n=B.nodes[B.center],center=project(n.x,n.y),target=targets.indexOf(B.center),lift=target>=0?16:2,active=target>=0?29:lift;
 var base='<g class="node center'+(target>=0?' target':'')+'" data-node="'+B.center+'" data-lift="'+lift+'" data-base-lift="'+lift+'" data-active-lift="'+active+'"><title>Centro</title><ellipse cx="'+center.x+'" cy="'+(center.y+15)+'" rx="60" ry="55" fill="'+p.shadow+'" opacity=".58"/>'+
 '<path class="tile-riser" d="'+centerRiser(center,lift)+'" data-rest-d="'+centerRiser(center,lift)+'" data-focus-d="'+centerRiser(center,active)+'" fill="'+p.base+'" stroke="'+p.baseStroke+'" stroke-width="2.5"/>'+
 '<g class="tile-pillow" transform="translate(0 '+(-lift)+')"><ellipse class="tile-face" cx="'+center.x+'" cy="'+center.y+'" rx="55" ry="55" fill="'+p.track[3]+'" stroke="'+p.ridge+'" stroke-width="3"/><ellipse cx="'+center.x+'" cy="'+center.y+'" rx="47" ry="47" fill="'+p.badge+'" stroke="'+p.badgeRim+'" stroke-width="2"/>'+
 cats.map(function(c,i){return '<path d="'+pieSlice(center.x,center.y,41,41,i)+'" fill="'+blend(c.color,p.tileMid,.23)+'" stroke="'+p.badgeInner+'" stroke-width="2.2"/>';}).join('')+
 '<ellipse cx="'+center.x+'" cy="'+center.y+'" rx="14" ry="14" fill="'+p.badgeInner+'" stroke="'+p.metal+'" stroke-width="1.8"/><path d="'+star(center.x,center.y,10)+'" fill="'+p.metal+'" stroke="'+p.focus+'" stroke-width="1.2"/>';
 if(target>=0)base+=badge(center,target+1,true,p,false);
 return base+'</g></g>';
}
function tileGraphic(n,cats,targets,state,routeText,p){
 var c=n.cat<0?p.special[0]:cats[n.cat].color,v=state.mode==='clear'?state.visited[n.id]:0,target=targets.indexOf(n.id),path=tileShape(n),pr=project(n.x,n.y),special=n.type==='bonus',hq=n.type==='hq',
  lift=target>=0?16:1,active=target>=0?29:lift,fill=v===1?p.track[2]:v===-1?p.base:special?'url(#tile-special)':'url(#tile-'+n.cat+')',side=v?p.base:special?p.track[3]:blend(c,p.side,.57),ink=v?p.highlight:special?p.ink:blend(c,p.ink,.8),outline=hq?p.metal:blend(c,p.highlight,.25);
 var shadow='<path class="tile-shadow" d="'+path+'" transform="translate(0 11)" fill="'+p.shadow+'" stroke="'+p.shadow+'" stroke-width="4" opacity=".54"/>';
 // A muted highlight and colored side wall give the tiles a soft molded finish.
 var restWall=riser(n,lift),wallAttrs=target>=0?' data-rest-d="'+restWall+'" data-focus-d="'+riser(n,active)+'"':'';
 var sideWall='<path class="tile-riser" d="'+restWall+'"'+wallAttrs+' fill="'+side+'" stroke="'+blend(side,p.shadow,.35)+'" stroke-width="1.8"/>';
 var face='<g class="tile-pillow" transform="translate(0 '+(-lift)+')"><path class="tile-face" d="'+path+'" fill="'+fill+'" stroke="'+outline+'" stroke-width="'+(hq?3:1.55)+'"/><path d="'+path+'" fill="none" stroke="'+p.highlight+'" stroke-width="'+(hq?1.8:1.4)+'" opacity=".42"/>';
 if(hq)face+=wedgeEmblem(pr,c,p);
 if(target>=0){face+='<path class="tile-target-halo" pointer-events="none" d="'+path+'" fill="none" stroke="'+p.target+'" stroke-width="3.2"/>'+badge(hq?{x:pr.x+18,y:pr.y-14}:pr,target+1,hq,p,hq);}
 else if(v)face+='<text x="'+(pr.x+(hq?17:0))+'" y="'+(pr.y+6)+'" text-anchor="middle" fill="'+ink+'" font-size="19" font-weight="900">'+(v===1?'✓':'×')+'</text>';
 else if(hq){} else if(special)face+='<text x="'+pr.x+'" y="'+(pr.y+7)+'" text-anchor="middle" fill="'+ink+'" font-size="22" font-weight="900">'+(state.mode==='friends'?'?':'↻')+'</text>';
 else face+=glyph(n.cat,pr.x,pr.y,15.5,ink);
 return '<g data-node="'+n.id+'" class="node '+n.type+(target>=0?' target':'')+(v===1?' cleared':v===-1?' failed':'')+'" data-lift="'+lift+'" data-base-lift="'+lift+'" data-active-lift="'+active+'"><title>'+esc(routeText(n))+'</title>'+shadow+sideWall+face+'</g></g>';
}
function render(B,cats,colors,state,routeText){
 var targets=state.stage==='choose'?state.destinations.map(function(x){return x.id;}):[],edge=[],groups={},theme=Themes.boardId(state.boardTheme),p=Themes.board(theme);
 B.edges.forEach(function(adj,i){adj.forEach(function(j){if(j>i){var a=project(B.nodes[i].x,B.nodes[i].y),b=project(B.nodes[j].x,B.nodes[j].y);edge.push('M'+pt(a)+'L'+pt(b));}});});
 var floor='<rect width="'+W+'" height="'+H+'" fill="url(#felt-dot)"/>'+Themes.decor(theme);
 var tiles=B.nodes.filter(function(n){return n.type!=='center';}).sort(function(a,b){return a.y-b.y;}),normal=tiles.filter(function(n){return targets.indexOf(n.id)<0;}).map(function(n){return tileGraphic(n,cats,targets,state,routeText,p);}).join(''),raised=tiles.filter(function(n){return targets.indexOf(n.id)>=0;}).map(function(n){return tileGraphic(n,cats,targets,state,routeText,p);}).join(''),centerShape=centerGraphic(B,cats,targets,p);
 if(targets.indexOf(B.center)>=0)raised+=centerShape;else normal+=centerShape;
 var players=state.mode==='friends'?[{id:'shared',index:state.turn,pos:state.shared,name:state.players[state.turn].name,pieces:state.players[state.turn].pieces,theme:state.players[state.turn].theme}]:state.players.map(function(p,i){return {id:i,index:i,pos:p.pos,name:p.name,pieces:p.pieces,theme:p.theme};});
 players.forEach(function(p){(groups[p.pos]||(groups[p.pos]=[])).push(p);});
 var tokens=players.slice().sort(function(a,b){return Number(a.index===state.turn)-Number(b.index===state.turn);}).map(function(p){var group=groups[p.pos],i=group.indexOf(p),n=B.nodes[p.pos]||B.nodes[B.center],loc=project(n.x,n.y),col=group.length===1?0:(i%3-(Math.min(group.length,3)-1)/2)*29,row=group.length<4?0:(Math.floor(i/3)-.5)*30;loc.x+=col;loc.y+=row;return tokenGraphic(p.id,p.name,p.index,p.pieces,cats,tokenColor(p.index,colors),p.index===state.turn,loc,p.theme,Themes.board(theme));}).join('');
 return '<div class="wheel board-scene theme-board-'+theme+'" data-board-theme="'+theme+'" style="background-color:'+p.floorEdge+'"><div id="board-camera" class="camera-world" data-scale="1.000"><svg class="stage-svg board-art" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Tablero de seis categorías con 73 casillas y fichas">'+defs(cats,p)+
 '<rect width="1240" height="760" rx="20" fill="url(#board-floor)"/>'+floor+
 // Layered midnight tabletop: soft black shadow, blue slate side and muted
 // gold metal accent. No filters or animated lighting.
 '<path d="'+ring(49.5)+'" transform="translate(0 26)" fill="'+p.shadow+'" stroke="'+p.shadow+'" stroke-width="18" opacity=".57"/>'+
 '<path d="'+ring(49.5)+'" transform="translate(0 16)" fill="'+p.base+'" stroke="'+p.baseStroke+'" stroke-width="6"/>'+
 '<path class="board-playing-face" d="'+ring(49.1)+'" fill="url(#board-table)" stroke="'+p.rim+'" stroke-width="12"/>'+
 '<path d="'+ring(48.10)+'" fill="none" stroke="'+p.rimInner+'" stroke-width="7"/>'+
 '<path d="'+ring(47.0)+'" fill="none" stroke="'+p.accent+'" stroke-width="3.5"/>'+
 '<path d="'+ring(46.1)+'" fill="none" stroke="'+p.ridge+'" stroke-width="1.8"/>'+
 '<path d="'+ring(38.1)+'" fill="none" stroke="'+p.inset+'" stroke-width="2" opacity=".45"/>'+Themes.inlay(theme)+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="'+p.track[0]+'" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="'+p.track[1]+'" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>'+
 '<path d="'+edge.join(' ')+'" fill="none" stroke="url(#board-track)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>'+normal+
 '<path id="board-route-preview-under" d="" fill="none" stroke="'+p.pathUnder+'" stroke-width="12" stroke-dasharray="14 12" opacity=".95" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>'+
 '<path id="board-route-preview" d="" fill="none" stroke="'+p.path+'" stroke-width="7" stroke-dasharray="14 12" opacity=".92" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>'+raised+
 '</svg><svg class="stage-svg token-layer" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+
 '<path id="board-route-progress" d="" fill="none" stroke="'+p.progress+'" stroke-width="9" opacity=".95" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/><g id="board-tokens">'+tokens+'</g></svg></div><div class="camera-label" id="cameraLabel" aria-live="polite"></div><button id="zoomBoard" class="secondary studio-zoom" type="button" aria-pressed="true">⛶ Ver tablero completo</button></div>';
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
 if(medallion){var badgeGroup=medallion.parentNode;medallion.setAttribute('stroke',badgeGroup.getAttribute(focus?'data-focus-stroke':'data-rest-stroke'));}
}
function preview(el,B,path,follow){
 if(!el)return;setRoute(el,pathD(B,path));
 var id=path&&path.length?path[path.length-1]:null,old=el.querySelector('.node.target.selected-target'),next=id==null?null:el.querySelector('.node.target[data-node="'+id+'"]');
 if(old!==next){raiseTarget(old,false);raiseTarget(next,true);}
 if(follow!==undefined&&path&&path.length){el._previewPoints=path.map(function(id){var n=B.nodes[id];return project(n.x,n.y);});var first=el.querySelector('.active-token'),match=first&&first.getAttribute('transform').match(/translate\(([\d.-]+)[, ]+([\d.-]+)\)/);if(match)el._previewPoints[0]={x:+match[1],y:+match[2]};el._previewCamera=routeCamera(el._previewPoints,el);if(follow)applyCamera(el,el._previewCamera);}
}
function cameraFor(point,scale){
 if(scale<=1.001)return {x:0,y:0,scale:1};
 return {x:W/2-point.x*scale,y:H/2-point.y*scale,scale:scale};
}
// Frame the entire upcoming route once. A stationary camera is easier to follow
// than a 3x camera that pans with every hop, and the TV only composites one zoom.
function routeCamera(points,el){
 var xs=points.map(function(p){return p.x;}),ys=points.map(function(p){return p.y;});
 var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
 var dims=viewportUnits(el),scale=Math.min(CLOSE_SCALE,dims.w/(x1-x0+190),dims.h/(y1-y0+200));
 return cameraFor({x:(x0+x1)/2,y:(y0+y1)/2},Math.max(1,scale));
}
function viewportUnits(el){
 var g=el&&el.querySelector('#board-camera'),svg=g&&g.querySelector('.board-art'),
  w=g&&g.clientWidth||W,h=g&&g.clientHeight||H,u=Math.min((svg&&svg.clientWidth||w)/W,(svg&&svg.clientHeight||h)/H);
 return {w:w/u,h:h/u,pixelW:w,pixelH:h,unit:u};
}
function applyCamera(el,camera){
 var g=el.querySelector('#board-camera');if(!g)return;
 // Both SVG layers use the same uniform meet transform. Account for
 // unused space around the viewBox when centering a token in the viewport.
 var dims=viewportUnits(el),w=dims.pixelW,h=dims.pixelH,u=dims.unit,
  padX=(w-W*u)/2,padY=(h-H*u)/2,
  tx=camera.x*u+(1-camera.scale)*padX,ty=camera.y*u+(1-camera.scale)*padY;
 g.style.transform='translate3d('+(tx/w*100).toFixed(3)+'%, '+(ty/h*100).toFixed(3)+'%, 0) scale('+camera.scale.toFixed(3)+')';
 g.dataset.scale=camera.scale.toFixed(3);
}
function cameraAtToken(el,B,pos){
 var token=el.querySelector('.active-token'),match=token&&token.getAttribute('transform').match(/translate\(([\d.-]+)[, ]+([\d.-]+)\)/);
 var n=B.nodes[pos]||B.nodes[B.center];return match?{x:+match[1],y:+match[2]}:project(n.x,n.y);
}
function zoom(el,B,pos,on){if(!el)return;applyCamera(el,on?(el._routeCamera||el._previewCamera||cameraFor(cameraAtToken(el,B,pos),CLOSE_SCALE)):cameraFor({},1));el.classList.toggle('zoomed',!!on);}
var frameTimer=false;
function cancel(){sequence++;if(frame!=null){if(frameTimer)win.clearTimeout(frame);else win.cancelAnimationFrame(frame);frame=null;frameTimer=false;}}
function animate(el,B,path,tokenId,opts,done){
 cancel();var serial=sequence,token=el&&el.querySelector('#board-token-'+tokenId),label=el&&el.querySelector('#cameraLabel');
 if(!el||!token||!path||path.length<2||!win.requestAnimationFrame){done();return;}
 var points=path.map(function(id){var n=B.nodes[id];return project(n.x,n.y);}),startPos=token.getAttribute('transform').match(/translate\(([\d.-]+)[, ]+([\d.-]+)\)/);
 if(startPos)points[0]={x:+startPos[1],y:+startPos[2]};
 var duration=opts.teleport?620:Math.max(300,(opts.stepMs||330)),lead=380,hold=520,start=null,stepStart=null,landed=0,lastPaint=-Infinity,holdStart=null,progress=el.querySelector('#board-route-progress'),previewEl=el.querySelector('#board-route-preview'),lastCallback=null,slowFrames=0;
 var systemReduced=!!(win.matchMedia&&win.matchMedia('(prefers-reduced-motion: reduce)').matches);
 el._routePoints=points;el._routeCamera=routeCamera(points,el);el.classList.add('is-moving');if(previewEl)setRoute(el,pathD(B,path));
 function reduced(){return systemReduced||!!(opts.reduced&&opts.reduced());}
 function report(){if(label)label.textContent=opts.name+(opts.teleport?' · Teletransporte':' · '+landed+' / '+(path.length-1)+' casillas');el.dataset.step=String(landed);}
 function putToken(p){token.setAttribute('transform','translate('+fixed(p.x)+' '+fixed(p.y)+')');}
 report();
 function nextFrame(delay){if(reduced()){frameTimer=true;frame=win.setTimeout(function(){step(win.performance&&win.performance.now?win.performance.now():Date.now());},Math.max(0,delay||0));}else{frameTimer=false;frame=win.requestAnimationFrame(step);}}
 function step(now){
  if(!reduced()&&lastCallback!==null&&start!==null&&now-start>=lead&&holdStart===null&&opts.adaptive&&opts.adaptive()){
   slowFrames=now-lastCallback>85?slowFrames+1:Math.max(0,slowFrames-1);
   if(slowFrames>=3&&opts.onSlow){opts.onSlow();slowFrames=0;}
  }
  lastCallback=now;
  if(serial!==sequence)return;if(!el.isConnected&&typeof el.isConnected!=='undefined'){cancel();return;}
  if(start==null){start=now;zoom(el,B,path[0],!opts.follow||opts.follow());}
  if(now-start<lead){nextFrame(lead-(now-start));return;}
  if(holdStart!==null){if(now-holdStart>=hold){frame=null;el.classList.remove('is-moving');delete el._routeCamera;delete el._routePoints;done();return;}}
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
  nextFrame(holdStart!==null?Math.max(0,hold-(now-holdStart)):stepStart===null?0:Math.max(0,duration-(now-stepStart)));
 }
 nextFrame(0);
}
function resize(el,B,pos,on){if(!el)return;if(el._routePoints)el._routeCamera=routeCamera(el._routePoints,el);if(el._previewPoints)el._previewCamera=routeCamera(el._previewPoints,el);zoom(el,B,pos,on);}
return {render:render,project:project,preview:preview,zoom:zoom,resize:resize,animate:animate,cancel:cancel};
});
