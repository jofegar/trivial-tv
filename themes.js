/* Original, asset-free themes for Trivial TV. The names evoke broad genres;
   every symbol, costume and decoration is drawn here, with no official assets. */
(function(root,factory){var v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.TriviaThemes=v;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
var boards=[
 {id:'classic',label:'Clásico nocturno',description:'Azul marino, metal y detalles dorados.'},
 {id:'festive',label:'Navidad festiva',description:'Abetos, cintas, regalos y luces cálidas de invierno.'},
 {id:'sylvanian',label:'Bosque de miniaturas',description:'Inspiración Sylvanian; madera y hojas. Diseño original no oficial.'},
 {id:'marvel',label:'Héroes de cómic',description:'Inspiración Marvel; viñetas heroicas. Diseño original no oficial.'},
 {id:'warhammer',label:'Fortaleza gótica',description:'Inspiración Warhammer 40k; acero y bronce. Diseño original no oficial.'}
];
var tokens=[
 {id:'classic',label:'Clásica',description:'La ficha redonda de quesitos de toda la vida.'},
 {id:'marvel',label:'Héroe de cómic',description:'Inspiración Marvel; figura original con capa, no oficial.'},
 {id:'cats',label:'Gatitos',description:'Gatos curiosos de distintos pelajes y pañuelos.'},
 {id:'sylvanian',label:'Animalitos del bosque',description:'Inspiración Sylvanian; miniaturas originales no oficiales.'}
];
var palettes={
 classic:{floor:['#1d2b45','#152037','#0e1627'],table:['#293b55','#1f2e48','#17233c'],floorEdge:'#0e1627',base:'#1f2e49',baseStroke:'#3b4e6d',rim:'#61728b',rimInner:'#293d59',accent:'#ac9569',ridge:'#8ca0ba',inset:'#506580',track:['#142139','#60748f','#43536e','#34445f'],special:['#8797b0','#61738f','#475b78'],tileLight:'#b4c3d6',tileMid:'#253451',tileDark:'#15223b',side:'#0c182b',shadow:'#070c16',dot:'#b1bfd4',metal:'#c4a46e',focus:'#f0d093',target:'#e1c28d',badge:'#17233c',badgeInner:'#253451',badgeRim:'#91a5bc',ink:'#0c1628',path:'#d4b780',pathUnder:'#152039',progress:'#dab875',highlight:'#c2d0e0'},
 festive:{floor:['#244338','#142e2c','#102323'],table:['#315747','#254438','#1d382f'],floorEdge:'#102323',base:'#442d32',baseStroke:'#6c4545',rim:'#aa8055',rimInner:'#6e3c3d',accent:'#dbb976',ridge:'#a8c7a8',inset:'#58806a',track:['#182b27','#8b9873','#5c7155','#435a42'],special:['#b79d74','#88705c','#684b49'],tileLight:'#e4d1a1',tileMid:'#344638',tileDark:'#24362d',side:'#17281f',shadow:'#091611',dot:'#a9d2bf',metal:'#dbb979',focus:'#ffe0a0',target:'#e7c88b',badge:'#233a31',badgeInner:'#344d3a',badgeRim:'#bb9870',ink:'#18261f',path:'#f0cf85',pathUnder:'#1d3028',progress:'#ddb86f',highlight:'#d8e1c3'},
 sylvanian:{floor:['#3b5143','#2a3a32','#202d27'],table:['#5e4b37','#4d3e30','#3d3229'],floorEdge:'#202d27',base:'#3d2c24',baseStroke:'#6c4b39',rim:'#9a7954',rimInner:'#715039',accent:'#d2bd83',ridge:'#b2bb90',inset:'#8e7555',track:['#302820','#968369','#76664d','#62513d'],special:['#c2b997','#9c9670','#777853'],tileLight:'#e2d4b2',tileMid:'#4a513b',tileDark:'#3f372b',side:'#33271e',shadow:'#151b14',dot:'#bec7a8',metal:'#d0b97c',focus:'#ffe0a0',target:'#d5c38b',badge:'#3d3229',badgeInner:'#55493a',badgeRim:'#c1b18f',ink:'#29291d',path:'#e1c78a',pathUnder:'#3a3126',progress:'#c7ad79',highlight:'#e2dcc6'},
 marvel:{floor:['#293855','#222942','#161b30'],table:['#324264','#283550','#222b43'],floorEdge:'#161b30',base:'#3f2a39',baseStroke:'#77414d',rim:'#a06d69',rimInner:'#612d45',accent:'#d8b467',ridge:'#8da9c8',inset:'#667998',track:['#19253b','#758db0','#455c7c','#364a66'],special:['#c0a46c','#8e788a','#645873'],tileLight:'#bdcce9',tileMid:'#3d3557',tileDark:'#222941',side:'#172238',shadow:'#101420',dot:'#9faac8',metal:'#d8b469',focus:'#ffde8b',target:'#e4bd71',badge:'#252b43',badgeInner:'#363f5d',badgeRim:'#95a9c5',ink:'#121b2f',path:'#ebc479',pathUnder:'#1c263c',progress:'#dbb66b',highlight:'#ccd8ee'},
 warhammer:{floor:['#282e37','#20252d','#151922'],table:['#353d48','#2b333e','#222a34'],floorEdge:'#151922',base:'#1b2028',baseStroke:'#4a4c4b',rim:'#74787c',rimInner:'#3d444c',accent:'#a68b57',ridge:'#949591',inset:'#58616a',track:['#181d25','#73787a','#535b62','#414951'],special:['#a6a395','#7c7976','#575c60'],tileLight:'#aeb8bf',tileMid:'#353b45',tileDark:'#232a34',side:'#161b22',shadow:'#0b0e13',dot:'#8f9193',metal:'#b49b64',focus:'#f4d18a',target:'#d5b779',badge:'#202731',badgeInner:'#373f49',badgeRim:'#969b9d',ink:'#11171d',path:'#cfb27a',pathUnder:'#171e28',progress:'#c6aa73',highlight:'#b8c0c6'}
};
function has(list,id){return list.some(function(x){return x.id===id;});}
function boardId(id){return has(boards,id)?id:'classic';}
function tokenId(id){return has(tokens,id)?id:'classic';}
function board(id){return palettes[boardId(id)];}
function safeColor(c){return /^#[0-9a-f]{6}$/i.test(String(c||''))?String(c):'#d9e3ef';}
function safeIndex(i){i=Number(i);return isFinite(i)?Math.max(0,Math.min(5,Math.floor(i))):0;}
function mix(a,b,t){
 a=parseInt(safeColor(a).slice(1),16);b=parseInt(safeColor(b).slice(1),16);
 return '#'+[16,8,0].map(function(s){return ('0'+Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t).toString(16)).slice(-2);}).join('');
}
function star(x,y,r){var a=[];for(var i=0;i<10;i++){var d=-Math.PI/2+i*Math.PI/5,k=i%2?r*.44:r;a.push((x+Math.cos(d)*k).toFixed(1)+','+(y+Math.sin(d)*k).toFixed(1));}return 'M'+a.join('L')+'Z';}
function face(x,y,ink,cheek){return '<g class="token-face" transform="translate('+x+' '+y+')"><ellipse cx="-6.5" cy="-1.5" rx="2" ry="2.7" fill="'+ink+'"/><ellipse cx="6.5" cy="-1.5" rx="2" ry="2.7" fill="'+ink+'"/><ellipse cx="-11" cy="2.5" rx="3" ry="1.55" fill="'+cheek+'" opacity=".85"/><ellipse cx="11" cy="2.5" rx="3" ry="1.55" fill="'+cheek+'" opacity=".85"/><path d="M-3.5 3.7Q0 7.1 3.5 3.7" fill="none" stroke="'+ink+'" stroke-width="1.65" stroke-linecap="round"/></g>';}
function hero(color,i){
 var cape=['#a54650','#aa763d','#445aa1','#397963','#925f9c','#4f647d'][i],suit=mix(color,'#1a2840',.24),edge='#243248',skin='#f3cbad',mask=mix(color,'#28364e',.43);
 // Original compact hero, with cape and an abstract comet diamond insignia.
 return '<g class="theme-mascot hero-mascot"><path d="M20 29Q9 34 7 57L21 54 30 60 49 58 56 57Q52 39 43 29Z" fill="'+cape+'" stroke="'+edge+'" stroke-width="2.1" stroke-linejoin="round"/>'+
 '<path d="M25 37L19 47 21 60H29L32 49 35 60H43L45 47 39 37Z" fill="'+suit+'" stroke="'+edge+'" stroke-width="2" stroke-linejoin="round"/>'+
 '<path d="M22 45L14 48 14 54 24 52M42 45L50 48 50 54 40 52" fill="'+color+'" stroke="'+edge+'" stroke-width="2" stroke-linejoin="round"/>'+
 '<path d="M23 59H30L29 63H20Z M35 59H43L44 63H35Z" fill="'+edge+'"/>'+
 '<path d="M23 39L32 36 41 39 39 47 32 50 25 47Z" fill="'+mix(color,'#eed4a1',.45)+'" stroke="'+edge+'" stroke-width="1.5"/>'+
 '<path d="M32 39L35.5 43 32 47 28.5 43Z" fill="'+cape+'" stroke="'+edge+'" stroke-width=".7"/>'+
 '<path d="M16 24Q16 9 32 7Q48 9 48 24V30Q47 39 32 41Q17 39 16 30Z" fill="'+skin+'" stroke="'+edge+'" stroke-width="2"/>'+
 (i%3===0?'<path d="M15 23L18 12 24 5 32 9 40 5 46 12 49 23 42 20 32 23 22 20Z" fill="'+mask+'" stroke="'+edge+'" stroke-width="2" stroke-linejoin="round"/>':i%3===1?'<path d="M15 23V17Q16 5 32 5Q48 5 49 17V23L42 19 32 21 22 19Z" fill="'+mask+'" stroke="'+edge+'" stroke-width="2"/>':'<path d="M16 19Q18 8 32 7Q45 8 48 19L41 17 32 21 22 17Z" fill="'+mask+'" stroke="'+edge+'" stroke-width="2"/>')+
 '<path d="M17 22Q24 18 31 23L32 24 33 23Q40 18 47 22L45 30Q38 33 33 28H31Q26 33 19 30Z" fill="'+mask+'" stroke="'+edge+'" stroke-width="1.7"/>'+
 '<path d="M21 24Q25 22 29 25L27 27H22Z M35 25Q39 22 43 24L42 27H37Z" fill="#f4f6eb"/>'+
 '<path class="token-face" d="M27 34Q32 38 37 34" fill="none" stroke="'+edge+'" stroke-width="1.65" stroke-linecap="round"/>'+
 '<path d="M20 14Q25 9 29 10" stroke="#d5e5ed" stroke-width="2" opacity=".6" stroke-linecap="round" fill="none"/></g>';
}
function cats(color,i){
 var fur=['#dfb079','#8e9ba6','#c6a8a1','#efe0c4','#b17b58','#5d6572'][i],patch=['#9e6544','#566474','#9c7164','#c3a36f','#794a38','#c3c8c9'][i],edge='#39404b',muzzle=mix(fur,'#fff1d3',.56);
 return '<g class="theme-mascot cat-mascot"><path d="M44 52Q60 43 54 33Q52 30 49 34" fill="none" stroke="'+edge+'" stroke-width="7" stroke-linecap="round"/><path d="M44 52Q60 43 54 33Q52 30 49 34" fill="none" stroke="'+fur+'" stroke-width="4.5" stroke-linecap="round"/>'+
 '<ellipse cx="32" cy="48" rx="15.5" ry="15" fill="'+fur+'" stroke="'+edge+'" stroke-width="2"/>'+
 '<ellipse cx="24" cy="60" rx="7" ry="3.5" fill="'+muzzle+'" stroke="'+edge+'" stroke-width="1.4"/><ellipse cx="40" cy="60" rx="7" ry="3.5" fill="'+muzzle+'" stroke="'+edge+'" stroke-width="1.4"/>'+
 '<path d="M19 39Q31 48 45 39L42 47 32 51 22 47Z" fill="'+color+'" stroke="'+edge+'" stroke-width="1.7"/><path d="M32 47L38 57 29 52Z" fill="'+mix(color,'#e8c98c',.18)+'" stroke="'+edge+'" stroke-width="1.2"/>'+
 '<path d="M13 22L10 4Q11 1 14 3L28 14 36 14 50 3Q53 2 54 5L51 23Q55 29 52 37Q47 45 32 45Q17 45 12 37Q9 29 13 22Z" fill="'+fur+'" stroke="'+edge+'" stroke-width="2.1" stroke-linejoin="round"/>'+
 '<path d="M14 10L22 17 16 21Z M50 10L48 21 42 17Z" fill="#e8aaa9"/>'+
 (i%2===0?'<path d="M22 12L27 20 32 14 37 20 42 12" fill="none" stroke="'+patch+'" stroke-width="2.6" stroke-linecap="round"/><path d="M14 27L20 29M14 32L20 33M50 27L44 29M50 32L44 33" stroke="'+patch+'" stroke-width="2.2" stroke-linecap="round"/>':'<path d="M32 14Q44 12 50 22L46 29Q34 27 32 14Z" fill="'+patch+'" opacity=".82"/>')+
 '<ellipse cx="32" cy="34" rx="12" ry="8" fill="'+muzzle+'"/><ellipse cx="24" cy="28" rx="2.5" ry="3.2" fill="'+edge+'"/><ellipse cx="40" cy="28" rx="2.5" ry="3.2" fill="'+edge+'"/><path class="token-face" d="M29 32L35 32 32 35Q29 38 26 36M32 35Q35 38 38 36" fill="#c27c7c" stroke="'+edge+'" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 30L19 32M8 36L19 35M56 30L45 32M56 36L45 35" stroke="'+edge+'" stroke-width="1.35" stroke-linecap="round"/></g>';
}
function woodland(color,i){
 var kind=i%3,fur=kind===0?'#e5d4b9':kind===1?'#aa805d':'#c6895b',edge='#554936',muzzle=kind===2?'#f2dbb8':'#f0dfc6',cloth=mix(color,'#dfd0ad',.22);
 var ears=kind===0?'<ellipse cx="22" cy="11" rx="6.3" ry="15" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.9"/><ellipse cx="42" cy="11" rx="6.3" ry="15" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.9"/><ellipse cx="22" cy="11" rx="3.1" ry="10" fill="#e7aeae"/><ellipse cx="42" cy="11" rx="3.1" ry="10" fill="#e7aeae"/>':kind===1?'<circle cx="16" cy="17" r="9" fill="'+fur+'" stroke="'+edge+'" stroke-width="2"/><circle cx="48" cy="17" r="9" fill="'+fur+'" stroke="'+edge+'" stroke-width="2"/><circle cx="16" cy="17" r="5" fill="#d3a68e"/><circle cx="48" cy="17" r="5" fill="#d3a68e"/>':'<path d="M12 23L13 3 29 15M35 15L51 3 52 23" fill="'+fur+'" stroke="'+edge+'" stroke-width="2" stroke-linejoin="round"/><path d="M17 10L20 20 25 17M47 10L44 20 39 17" fill="#e4b2a0"/>';
 var outfit=i<3?'<path d="M21 40L16 57H48L43 40Z" fill="'+cloth+'" stroke="'+edge+'" stroke-width="1.6"/><path d="M25 40L24 49H40L39 40M24 49L21 57H43L40 49" fill="#f4e9ce" stroke="'+edge+'" stroke-width="1.1"/><circle cx="28" cy="45" r="1.4" fill="#a88855"/><circle cx="36" cy="45" r="1.4" fill="#a88855"/>':'<path d="M20 41L18 50 21 60H30L32 52 34 60H43L46 50 44 41Z" fill="'+cloth+'" stroke="'+edge+'" stroke-width="1.6"/><path d="M23 42L27 48 32 45 37 48 41 42M27 48V55H37V48" fill="#f4e9ce" stroke="'+edge+'" stroke-width="1.15"/><circle cx="32" cy="50.5" r="1.2" fill="#a88855"/><circle cx="32" cy="54" r="1.2" fill="#a88855"/>';
 return '<g class="theme-mascot woodland-mascot">'+(kind===2?'<path d="M43 53Q58 44 60 53Q59 62 43 61Z" fill="'+fur+'" stroke="'+edge+'" stroke-width="2"/><path d="M53 49Q60 48 60 53Q58 57 54 58Z" fill="'+muzzle+'"/>':'')+
 '<ellipse cx="32" cy="48" rx="16" ry="15" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.8"/><ellipse cx="21.5" cy="60" rx="7" ry="3.5" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.3"/><ellipse cx="42.5" cy="60" rx="7" ry="3.5" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.3"/>'+
 outfit+'<ellipse cx="13.5" cy="48" rx="4.2" ry="7.5" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.5"/><ellipse cx="50.5" cy="48" rx="4.2" ry="7.5" fill="'+fur+'" stroke="'+edge+'" stroke-width="1.5"/>'+
 ears+'<ellipse cx="32" cy="28.5" rx="21" ry="18.2" fill="'+fur+'" stroke="'+edge+'" stroke-width="2"/>'+
 (kind===2?'<path d="M13 29Q21 24 31 36Q43 24 51 29Q49 45 32 46Q15 45 13 29Z" fill="'+muzzle+'"/>':'<ellipse cx="32" cy="35" rx="12" ry="9" fill="'+muzzle+'"/>')+
 face(32,30,edge,'#d8a39d')+'<ellipse cx="32" cy="31.5" rx="2.5" ry="1.8" fill="#8c5c52"/>'+
 '<path d="M22 30l-2 -1M42 30l2 -1M20 34l-2 -1M44 34l2 -1" fill="none" stroke="#b09076" stroke-width="1" stroke-linecap="round" opacity=".65"/></g>';
}
function tokenArt(id,color,index){
 id=tokenId(id);color=safeColor(color);index=safeIndex(index);
 return id==='marvel'?hero(color,index):id==='cats'?cats(color,index):id==='sylvanian'?woodland(color,index):'';
}
var categoryColors=['#46bdeb','#ffd05a','#bb9af8','#65db92','#ff81b1','#ff9d67'];
function slice(cx,cy,rx,ry,i){
 var a=-Math.PI/2+i*Math.PI/3,b=a+Math.PI/3;
 return 'M'+cx+' '+cy+'L'+(cx+Math.cos(a)*rx)+' '+(cy+Math.sin(a)*ry)+'A'+rx+' '+ry+' 0 0 1 '+(cx+Math.cos(b)*rx)+' '+(cy+Math.sin(b)*ry)+'Z';
}
function tokenPreview(id,color,index){
 id=tokenId(id);color=safeColor(color);index=safeIndex(index);
 var rim=mix(color,'#ced7e1',.16),side=mix(color,'#263448',.4),p='<ellipse cx="48" cy="82" rx="32" ry="8" fill="#101827" opacity=".4"/>'+
 '<path d="M16 69A32 18 0 0 1 80 69V77A32 17 0 0 1 16 77Z" fill="'+side+'" stroke="#203046" stroke-width="2"/>'+
 '<ellipse cx="48" cy="68" rx="32" ry="19" fill="'+rim+'" stroke="#c5d0df" stroke-width="2"/><ellipse cx="48" cy="68" rx="25" ry="15" fill="#253451" stroke="#9aabc0" stroke-width="1.5"/>'+
 categoryColors.map(function(c,i){return '<path d="'+slice(48,68,23,13,i)+'" fill="'+(id==='classic'?c:mix(c,'#253451',.35))+'" stroke="#253451" stroke-width="1.2"/>';}).join('')+
 '<circle cx="48" cy="68" r="5" fill="#f0c980" stroke="#253451" stroke-width="1"/>';
 if(id==='classic')p+=face(48,81,'#17233c','#d88996');
 else p+='<g transform="translate(18 6) scale(.94)">'+tokenArt(id,color,index)+'</g>';
 return '<svg class="theme-preview theme-token-preview" data-theme-preview="'+id+'" viewBox="0 0 96 96" aria-hidden="true" focusable="false">'+p+'</svg>';
}
function ornament(x,y,a,color){return '<g transform="translate('+x+' '+y+') scale('+a+')"><path d="M0 -14V-7" stroke="#bbbd8a" stroke-width="2"/><circle r="8" fill="'+color+'" stroke="#e3c58b" stroke-width="1.5"/><path d="M-7 0Q0 -4 7 0M-5 5Q0 1 5 5" stroke="#e2c68e" stroke-width="1.4" fill="none"/></g>';}
function gift(x,y,a,c){return '<g transform="translate('+x+' '+y+') scale('+a+')"><rect x="-16" y="-12" width="32" height="27" rx="2" fill="'+c+'" stroke="#e0bd83" stroke-width="1.5"/><rect x="-18" y="-15" width="36" height="7" rx="2" fill="'+mix(c,'#efd099',.28)+'"/><path d="M-3 -15V15H3V-15M0 -15Q-18 -25 -12 -29Q-5 -32 0 -15Q5 -32 12 -29Q18 -25 0 -15" fill="#d7b66f" stroke="#e6c88b" stroke-width="1"/></g>';}
function leaf(x,y,a,rot,color){return '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+a+')"><path d="M0 14Q-19 -4 0 -24Q19 -4 0 14Z" fill="'+color+'" stroke="#c0b889" stroke-width="1.2"/><path d="M0 14V-19M0 0L-8 -8M0 -4L8 -13" fill="none" stroke="#c0b889" stroke-width="1.3" opacity=".6"/></g>';}
function decor(id){
 id=boardId(id);var p=board(id),s='';
 if(id==='classic'){[[55,70,12],[1177,68,11],[55,688,9],[1180,685,13],[104,96,5],[1134,101,5],[103,662,5],[1136,654,6]].forEach(function(a){s+='<path d="'+star(a[0],a[1],a[2])+'" fill="'+p.dot+'" opacity=".23"/>';});}
 if(id==='festive'){
  s='<g opacity=".86"><path d="M18 25Q63 41 109 23 M1130 23Q1177 42 1222 25" fill="none" stroke="#9eb58d" stroke-width="3" stroke-linecap="round"/>'+
  ornament(36,39,.95,'#a54d53')+ornament(64,48,1.05,'#c39a55')+ornament(93,38,.8,'#6fae87')+ornament(1148,42,.8,'#6fae87')+ornament(1178,49,1.05,'#c39a55')+ornament(1205,38,.95,'#a54d53')+
  gift(56,701,1.3,'#a14d57')+gift(95,716,.75,'#4f8165')+gift(1181,704,1.2,'#537f65')+gift(1145,720,.72,'#b25b5a')+'</g>';
  [[22,85,6],[108,83,5],[1129,87,5],[1217,89,7],[22,654,6],[1198,649,7]].forEach(function(a){s+='<path d="'+star(a[0],a[1],a[2])+'" fill="#d6c18f" opacity=".48"/>';});
 }
 if(id==='sylvanian'){
  s='<g opacity=".8">'+leaf(38,44,1.2,-34,'#65835c')+leaf(74,53,.95,39,'#869b72')+leaf(106,30,.75,62,'#5a7658')+leaf(1200,44,1.15,37,'#65835c')+leaf(1166,55,.95,-38,'#869b72')+
  leaf(40,708,1.2,-56,'#708d62')+leaf(83,730,1,31,'#8c9d70')+leaf(1201,714,1.2,52,'#758b63')+leaf(1162,729,.85,-31,'#67825b')+
  '<g transform="translate(35 680)"><path d="M-4 -4H5L8 16H-7Z" fill="#e2d4ab"/><path d="M-17 -4Q-17 -22 1 -22Q18 -21 18 -4Z" fill="#a96b60" stroke="#d3b085" stroke-width="1.35"/><circle cx="-8" cy="-13" r="2.5" fill="#e7d6ac"/><circle cx="8" cy="-14" r="2.4" fill="#e7d6ac"/></g>'+
  '<g transform="translate(1204 672)"><path d="M-3 -4H5L6 15H-6Z" fill="#e2d4ab"/><path d="M-15 -4Q-15 -20 0 -20Q15 -20 15 -4Z" fill="#b17d51" stroke="#d3b085" stroke-width="1.35"/><circle cx="-6" cy="-12" r="2" fill="#e7d6ac"/><circle cx="7" cy="-13" r="2.2" fill="#e7d6ac"/></g></g>';
 }
 if(id==='marvel'){
  var bolt='<path d="M-8 -23L-23 3H-4L-10 25 25 -8H6L15 -23Z" fill="#c6aa73" stroke="#d8bf82" stroke-width="1.5" stroke-linejoin="round"/>';
  s='<g opacity=".6"><g transform="translate(57 53) rotate(-12)">'+bolt+'</g><g transform="translate(1183 53) rotate(12)">'+bolt+'</g>'+
  '<path d="M7 698V679L17 674V693H29V655H43V685H52V667H65V695H77V676H93V713H7Z M1148 713V687H1161V668H1173V691H1184V651H1198V683H1211V674H1227V713Z" fill="#6c7c99" stroke="#8a9ab6" stroke-width="1.5"/>'+
  '<path d="M15 44L45 58 17 72M1195 43L1177 58 1223 68M36 642L55 660 20 655M1195 642L1177 660 1220 655" fill="none" stroke="#b98676" stroke-width="2.8" stroke-linecap="round"/></g>';
 }
 if(id==='warhammer'){
  function arch(x,y,flip){return '<g transform="translate('+x+' '+y+') scale('+flip+' 1)" opacity=".66"><path d="M-21 29V-2L0 -32 21 -2V29Z" fill="#242c35" stroke="#a18c61" stroke-width="2.5"/><path d="M-12 28V1L0 -17 12 1V28M-21 15H-12M12 15H21" fill="none" stroke="#7d868b" stroke-width="2"/><circle cx="0" cy="3" r="5" fill="#a88d5b"/><path d="M0 -26V-8M-20 27H20" stroke="#a88d5b" stroke-width="1.8"/></g>';}
  s=arch(52,60,1)+arch(1188,60,-1)+arch(52,692,1)+arch(1188,692,-1);
  [[22,20],[88,20],[1152,20],[1218,20],[22,742],[88,742],[1152,742],[1218,742]].forEach(function(a){s+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="4.5" fill="#5d646b" stroke="#9b916e" stroke-width="1.2"/>';});
  s+='<path d="M14 102L46 102M19 110L46 110M1194 102L1226 102M1194 110L1221 110M14 651L46 651M19 659L46 659M1194 651L1226 651M1194 659L1221 659" stroke="#a68b57" stroke-width="2.1" opacity=".46"/>';
 }
 return '<g class="theme-decoration theme-decoration-'+id+'" pointer-events="none">'+s+'</g>';
}
// Restrained motifs inside the ring remain visible in a close camera view.
function inlay(id){
 id=boardId(id);var p=board(id),out='',places=[[350,246],[890,246],[350,500],[890,500]];
 if(id==='classic')return '';
 places.forEach(function(a){
  var mark='';
  if(id==='festive'){
   for(var i=0;i<6;i++){var t=i*60;mark+='<g transform="rotate('+t+')"><path d="M0 0V-28M0 -19L-6 -23M0 -19L6 -23" fill="none" stroke="'+p.accent+'" stroke-width="2.3" stroke-linecap="round"/></g>';}
  }else if(id==='sylvanian'){
   mark='<path d="M-28 14Q-22 -26 26 -22Q28 22 -28 14ZM-28 14L25 -22M-8 -1L-10 -15M5 -10L20 -4" fill="none" stroke="'+p.accent+'" stroke-width="2.2" stroke-linecap="round"/>';
  }else if(id==='marvel'){
   mark='<path d="M-2 -32L-23 2H-5L-11 30L30 -9H6L17 -32Z" fill="'+p.accent+'" stroke="'+p.ridge+'" stroke-width="1.8" stroke-linejoin="round"/>';
  }else if(id==='warhammer'){
   mark='<path d="M-24 28V-4L0 -33 24 -4V28ZM-13 27V0L0 -15 13 0V27" fill="none" stroke="'+p.accent+'" stroke-width="2.5"/><circle cy="3" r="5" fill="'+p.accent+'"/><path d="M-24 16H-13M13 16H24" fill="none" stroke="'+p.accent+'" stroke-width="2.5"/>';
  }
  out+='<g transform="translate('+a[0]+' '+a[1]+')" opacity=".15">'+mark+'</g>';
 });
 return '<g class="theme-inlay theme-inlay-'+id+'" pointer-events="none">'+out+'</g>';
}
function boardPreview(id){
 id=boardId(id);var p=board(id),cx=120,cy=70,rx=101,ry=51,s='<rect width="240" height="144" rx="12" fill="'+p.floorEdge+'"/><g transform="scale(.19355 .18947)">'+decor(id)+'</g><ellipse cx="120" cy="77" rx="108" ry="55" fill="'+p.shadow+'" opacity=".65"/><ellipse cx="120" cy="74" rx="106" ry="55" fill="'+p.base+'"/><ellipse cx="120" cy="69" rx="106" ry="54" fill="'+p.table[1]+'" stroke="'+p.rim+'" stroke-width="3.6"/><ellipse cx="120" cy="69" rx="102" ry="50" fill="none" stroke="'+p.accent+'" stroke-width="1.15"/>';
 for(var j=0;j<6;j++){var a=-Math.PI/2+j*Math.PI/3,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);s+='<path d="M'+cx+' '+cy+'L'+x+' '+y+'" stroke="'+p.track[2]+'" stroke-width="7.5" stroke-linecap="round"/>';for(var k=1;k<5;k++){var r=k/5,xx=cx+(x-cx)*r,yy=cy+(y-cy)*r;s+='<rect x="'+(xx-5)+'" y="'+(yy-3.1)+'" width="10" height="6.2" rx="2" fill="'+mix(categoryColors[(j+k)%6],p.tileMid,.22)+'" stroke="'+p.side+'" stroke-width=".5"/>';}}
 for(var i=0;i<36;i++){var a=-Math.PI/2+i*Math.PI*2/36,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a),hq=i%6===0,w=hq?15:11,h=hq?10:7;s+='<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="2.4" fill="'+mix(categoryColors[(Math.floor(i/6)+i%6)%6],p.tileMid,.22)+'" stroke="'+(hq?p.metal:p.highlight)+'" stroke-width="'+(hq?1.4:.6)+'"/>';if(hq)s+='<path d="M'+(x-3)+' '+(y-2)+'Q'+x+' '+(y-5)+' '+(x+3)+' '+(y-2)+'L'+x+' '+(y+3)+'Z" fill="'+p.badge+'" stroke="'+p.metal+'" stroke-width=".55"/>';}
 s+='<ellipse cx="120" cy="70" rx="14" ry="9" fill="'+p.badge+'" stroke="'+p.metal+'" stroke-width="1.6"/>'+categoryColors.map(function(c,i){return '<path d="'+slice(120,70,11,7,i)+'" fill="'+mix(c,p.tileMid,.2)+'" stroke="'+p.badge+'" stroke-width=".65"/>';}).join('')+'<circle cx="120" cy="70" r="2.8" fill="'+p.metal+'"/>';
 return '<svg class="theme-preview theme-board-preview" data-theme-preview="'+id+'" viewBox="0 0 240 144" aria-hidden="true" focusable="false">'+s+'</svg>';
}
return {boards:boards,tokens:tokens,boardId:boardId,tokenId:tokenId,board:board,tokenArt:tokenArt,tokenPreview:tokenPreview,boardPreview:boardPreview,decor:decor,inlay:inlay};
});
