/* Regional map views for the existing Natural Earth 1:110m public-domain
   country paths. The bank is unchanged. Maps stay label-free. */
(function(root,factory){var v=factory(root);if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaMap=v;})(typeof window!=='undefined'?window:globalThis,function(win){
'use strict';
var W=720,H=360,ASPECT=1.78,lastPaths=null,cache=null,locatorCache=null;
function num(n){return Math.round(n*100)/100;}
function box(points){
 var x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
 points.forEach(function(p){x1=Math.min(x1,p[0]);x2=Math.max(x2,p[0]);y1=Math.min(y1,p[1]);y2=Math.max(y2,p[1]);});
 return {x1:x1,y1:y1,x2:x2,y2:y2};
}
function area(points){var a=0;points.forEach(function(p,i){var q=points[(i+1)%points.length];a+=p[0]*q[1]-q[0]*p[1];});return Math.abs(a)/2;}
function parse(d){
 if(typeof d!=='string')return [];
 return d.split('M').slice(1).map(function(r){
  var points=[],m,re=/(-?\d+(?:\.\d+)?(?:e[-+]?\d+)?),(-?\d+(?:\.\d+)?(?:e[-+]?\d+)?)/gi;
  while((m=re.exec(r)))points.push([+m[1],+m[2]]);
  return points.length>=3?{d:'M'+r,points:points,b:box(points),area:area(points)}:null;
 }).filter(Boolean);
}
function getData(paths){
 paths=paths||win.MAP_PATHS;
 if(!paths||typeof paths!=='object')return null;
 if(lastPaths===paths&&cache)return cache;
 var countries=Object.create(null);
 Object.keys(paths).forEach(function(k){if(/^[A-Z0-9]{2,5}$/.test(k)){var parts=parse(paths[k]);if(parts.length)countries[k]=parts;}});
 lastPaths=paths;cache=countries;locatorCache=null;return countries;
}
function centreX(b){return (b.x1+b.x2)/2;}
function shiftedBox(b,dx){return{x1:b.x1+dx,x2:b.x2+dx,y1:b.y1,y2:b.y2};}
function union(a,b){return{x1:Math.min(a.x1,b.x1),y1:Math.min(a.y1,b.y1),x2:Math.max(a.x2,b.x2),y2:Math.max(a.y2,b.y2)};}
function near(a,b){var dx=Math.max(0,a.x1-b.x2,b.x1-a.x2),dy=Math.max(0,a.y1-b.y2,b.y1-a.y2);return Math.sqrt(dx*dx+dy*dy);}
function intersects(a,b){return a.x2>=b.x1&&a.x1<=b.x2&&a.y2>=b.y1&&a.y1<=b.y2;}
// Start with the largest coherent mainland/island. Join nearby islands and
// territories, wrapping longitude to the closest copy across the dateline.
// Far-off overseas fragments must not zoom an otherwise small country out
// to an entire ocean (e.g. mainland France versus French Guiana).
function coherentBounds(parts){
 var sorted=parts.slice().sort(function(a,b){return b.area-a.area;}),anchor=sorted[0],b=Object.assign({},anchor.b),rest=sorted.slice(1);
 var threshold=Math.max(8,Math.min(34,Math.max(b.x2-b.x1,b.y2-b.y1)*.65));
 var changed=true;
 while(changed&&rest.length){changed=false;
  for(var i=rest.length-1;i>=0;i--){
   var other=rest[i],dx=Math.round((centreX(b)-centreX(other.b))/W)*W,shifted=shiftedBox(other.b,dx);
   if(near(b,shifted)<=threshold){b=union(b,shifted);rest.splice(i,1);changed=true;}
  }
 }
 return b;
}
function viewport(code,paths){
 var data=getData(paths),parts=data&&data[code];if(!parts)return null;
 var land=coherentBounds(parts),landW=land.x2-land.x1,landH=land.y2-land.y1;
 // Include real neighbours and recognisable coastline, yet retain useful
 // scale for a small country. Match the wide TV map pane.
 var tiny=Math.max(landW,landH)<3;
 var width=Math.max(tiny?16:24,landW*1.62+8),height=Math.max(tiny?9:15,landH*1.64+7);
 if(width/height<ASPECT)width=height*ASPECT;else height=width/ASPECT;
 if(width>W){width=W;height=Math.min(H,width/ASPECT);}
 if(height>H){height=H;width=Math.min(W,height*ASPECT);}
 var cx=centreX(land),cy=(land.y1+land.y2)/2;
 // Keep latitude inside the world; longitude may intentionally cross +/-180.
 var x=cx-width/2,y=Math.max(0,Math.min(H-height,cy-height/2));
 // If an exceptional geometry fills the full longitude, retain one full world.
 if(width>=W-1)x=0;
 var v={x:num(x),y:num(y),w:num(width),h:num(height),land:land};
 v.b={x1:v.x,y1:v.y,x2:v.x+v.w,y2:v.y+v.h};
 return v;
}
function shiftedPath(part,dx){
 if(!dx)return part.d;
 return 'M'+part.points.map(function(p){return num(p[0]+dx)+','+num(p[1]);}).join('L')+'Z';
}
function visiblePath(parts,b){
 var out='';
 parts.forEach(function(p){
  // Visible copies of the world at the antimeridian. The normal source
  // is split at that meridian, so no giant spurious polygon is created.
  [-W,0,W].forEach(function(dx){if(intersects(shiftedBox(p.b,dx),b))out+=shiftedPath(p,dx);});
 });
 return out;
}
// The small locator does not need full 1:110m detail. Collapse its
// subpixel points and use one SVG path, keeping this extra context light.
function overview(data){
 if(locatorCache!==null)return locatorCache;
 var all='';
 Object.keys(data).forEach(function(k){data[k].forEach(function(part){
  var kept=[part.points[0]],last=part.points[0];
  part.points.slice(1,-1).forEach(function(p){var dx=p[0]-last[0],dy=p[1]-last[1];if(dx*dx+dy*dy>=9){kept.push(p);last=p;}});
  if(kept.length<3)return;
  all+='M'+kept.map(function(p){return Math.round(p[0])+','+Math.round(p[1]);}).join('L')+'Z';
 });});
 locatorCache=all;return all;
}
function worldLocator(data,v){
 var shapes='<path d="'+overview(data)+'" fill-rule="evenodd"/>';
 var rects='';
 [-W,0,W].forEach(function(dx){
  var a=Math.max(0,v.x+dx),b=Math.min(W,v.x+dx+v.w);
  if(b>a)rects+='<rect class="locator-window" x="'+num(a)+'" y="'+v.y+'" width="'+num(b-a)+'" height="'+v.h+'" rx="1"/>';
 });
 return '<div class="map-locator" aria-hidden="true"><svg viewBox="0 0 720 360" focusable="false"><g class="locator-land">'+shapes+'</g>'+rects+'</svg><span>Ubicación aproximada</span></div>';
}
function render(code,paths){
 if(typeof code!=='string'||!/^[A-Z0-9]{2,5}$/.test(code))return '';
 var data=getData(paths),v=viewport(code,paths);if(!data||!v)return '';
 var target=visiblePath(data[code],v.b),other='',count=0;
 if(!target)return '';
 Object.keys(data).forEach(function(k){
  if(k===code)return;
  var d=visiblePath(data[k],v.b);
  if(d){count++;other+='<path d="'+d+'" fill-rule="evenodd"/>';}
 });
 // A neutral locator in the margin preserves world context for isolated
 // islands without shrinking the actual question map or naming the answer.
 var locator=count<2||v.w<50?worldLocator(data,v):'';
 return '<figure class="visual-map regional-map"><button type="button" class="map-viewport map-zoom-trigger" aria-label="Ampliar mapa" aria-expanded="false"><svg class="map-primary" viewBox="'+[v.x,v.y,v.w,v.h].join(' ')+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa regional con un país destacado en amarillo" focusable="false"><g class="map-land">'+other+'</g><path class="map-target" d="'+target+'" fill-rule="evenodd"/></svg></button><figcaption class="map-caption"><span><i aria-hidden="true"></i> País destacado</span><span class="map-caption-secondary">⌕ OK · Ampliar mapa</span></figcaption>'+locator+'</figure>';
}
return {render:render,viewport:viewport,coherentBounds:coherentBounds,parse:parse};
});
