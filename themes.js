/* Original, asset-free themes for Trivial TV. The names evoke broad genres;
   every miniature and decoration is drawn here, with no official artwork. */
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
 {id:'marvel',label:'Héroes Marvel',description:'Seis héroes reconocibles; ilustraciones no oficiales.'},
 {id:'cats',label:'Gatitos',description:'Seis gatitos distintos, cada uno con su personalidad.'},
 {id:'sylvanian',label:'Animalitos del bosque',description:'Estética Sylvanian; seis animalitos diferentes.'},
 {id:'festive',label:'Navidad',description:'Seis pequeños personajes navideños.'}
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
/* Each seat has a distinct silhouette and identity; the rim still supplies the
   canonical player colour even when the miniature's natural palette differs. */
var characterNames={
 classic:['Ficha blanca','Ficha roja','Ficha azul','Ficha amarilla','Ficha morada','Ficha verde'],
 marvel:['Caballero Luna','Iron Man','Capitán América','Thor','Ojo de Halcón','Hulk'],
 cats:['Persa blanco','Atigrado naranja','Azul ruso','Siamés','Gato negro','Calicó'],
 sylvanian:['Conejito','Zorrito','Husky','Ardilla','Koala','Osito'],
 festive:['Muñeco de nieve','Papá Noel','Pingüino de invierno','Galleta de jengibre','Cascanueces','Elfo de Navidad']
};
function characterName(id,i){return characterNames[tokenId(id)][safeIndex(i)];}
function sh(d,f,stroke,w){return '<path d="'+d+'" fill="'+f+'" stroke="'+(stroke||'#263044')+'" stroke-width="'+(w||1.7)+'" stroke-linecap="round" stroke-linejoin="round"/>';}
function cir(x,y,r,f,s,w){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||1.7)+'"':'')+'/>';}
function ell(x,y,rx,ry,f,s,w){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||1.7)+'"':'')+'/>';}
function rect(x,y,w,h,r,f,s,sw){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="'+(sw||1.7)+'"':'')+'/>';}
function eyeSlits(c){return sh('M19 23L28 25 27 28 20 27Z M45 23L36 25 37 28 44 27Z',c,'#273143',.7);}
function littleBody(suit,gloves,boots,edge){return sh('M23 35L17 43 15 53 22 55 23 48 24 61H31L32 51 35 61H42L41 49 43 55 50 53 47 42 41 35Z',suit,edge)+sh('M15 50L23 51 22 56 15 55Z M42 51L50 50 50 55 43 56Z',gloves,edge)+sh('M23 58H31V63H20Z M35 58H43L46 63H35Z',boots,edge);}
function hero(color,i){
 var edge='#293046',skin='#efc1a0',s='';
 if(i===0){ // Moon Knight: hood, lunar emblem, silver crescent.
  s=sh('M20 27Q7 34 8 61L20 58 31 62 45 58 56 61Q55 35 44 27Z','#d4e0e9',edge)+littleBody('#d7e2eb','#f6f7f2','#aabad0',edge)+sh('M24 39Q32 37 40 39L39 49Q32 54 25 49Z','#eef3f6',edge)+sh('M35 40A5 5 0 1 0 35 49A4.3 4.3 0 0 1 35 40Z','#7388a7',edge,.7)+sh('M13 25Q13 7 32 3Q51 7 51 25L45 37 32 42 19 37Z','#f0f3f5',edge)+sh('M19 25Q19 11 32 10Q45 11 45 25L40 34 32 38 24 34Z','#71839c',edge)+sh('M20 23L32 19 44 23 40 34 32 38 24 34Z','#d5dfe6',edge)+eyeSlits('#f3faff');
 } else if(i===1){ // Iron Man: red suit, gold mask, glowing arc reactor.
  s=littleBody('#b32437','#d29a43','#b32437',edge)+sh('M22 39L32 36 42 39 40 51 32 54 24 51Z','#c23238',edge)+cir(32,45,5,'#c7f5ff','#e1bf72',1.8)+sh('M16 20L19 10 26 5 38 5 45 10 48 20 47 30 41 40H23L17 30Z','#b82537',edge,2)+sh('M22 11L26 15 38 15 42 11 44 24 40 34 36 38 28 38 24 34 20 24Z','#e7b653',edge,1.3)+eyeSlits('#c4f6ff')+sh('M25 33L29 32 35 32 39 33 37 35H27Z','#885128',edge,.7)+sh('M15 18L13 28 17 31 18 21Z M49 18L51 28 47 31 46 21Z','#9a2030',edge,1.1);
 } else if(i===2){ // Captain America: blue cowl and star shield.
  s=littleBody('#3266a0','#b93846','#b93846',edge)+sh('M23 38H41V51H23Z','#3c6baf',edge)+sh(star(32,43,5),'#f4f3e5',edge,.65)+sh('M24 49H40V53H24Z','#e4dfd6',edge,.65)+sh('M18 22Q18 7 32 7Q46 7 46 22V31Q44 40 32 41Q20 40 18 31Z','#3973ad',edge)+sh('M21 27Q24 29 28 27L32 30 36 27Q40 29 43 27L42 34Q38 40 32 40Q26 40 22 34Z',skin,edge,1.1)+sh('M28 17L32 10 36 17M29 15H35','none','#f8f6e5',2)+eyeSlits('#f3f5eb')+sh('M28 34Q32 37 36 34','none',edge,1.5)+cir(47,48,13,'#c73c48',edge,1.7)+cir(47,48,10,'#f1e9d8',edge,.65)+cir(47,48,7,'#355f9c',edge,.65)+sh(star(47,48,5),'#fff4e0',edge,.5);
 } else if(i===3){ // Thor: yellow hair, winged helmet, cape and hammer.
  s=sh('M20 30Q8 38 9 61L24 58 40 58 54 61Q56 40 44 30Z','#a73c47',edge)+littleBody('#d0a640','#a7b5ca','#68543b',edge)+sh('M23 36L41 36 43 51H21Z','#3c4554',edge)+cir(27,41,3,'#d7e1e9')+cir(37,41,3,'#d7e1e9')+cir(27,49,2.4,'#d7e1e9')+cir(37,49,2.4,'#d7e1e9')+sh('M15 21Q13 7 32 6Q51 7 49 21L52 41 44 44 39 33 25 33 20 44 12 41Z','#e8bf5e',edge)+ell(32,25,15,17,skin,edge)+sh('M17 19Q20 6 32 7Q44 6 47 19L39 17 32 21 25 17Z','#b3c2d2',edge)+sh('M19 19L10 6 10 17 17 27Z M45 19L54 6 54 17 47 27Z','#dbe7ef',edge,1.2)+face(32,26,edge,'#d6a18b')+sh('M27 33Q32 39 37 33L35 40H29Z','#d2a44e',edge,.8)+rect(49,39,4,20,1,'#8c624b',edge)+rect(40,32,20,12,2,'#b3c3cf',edge)+sh('M10 44L5 49H11L8 57 19 45H13L16 39Z','#ffde65','#b69136',.9);
 } else if(i===4){ // Hawkeye: purple archer, bow and quiver.
  s=sh('M41 34L49 10 53 13 47 39Z','#8a633e',edge)+sh('M49 10L47 4 52 6 55 4 55 13Z','#dac18e',edge,1)+littleBody('#5e407e','#ac91d1','#302f48',edge)+sh('M22 38L41 38 35 45 27 50 25 45Z','#b28ad1',edge)+ell(32,24,16,19,skin,edge)+sh('M15 20Q16 3 32 5Q48 4 49 20L40 17 31 20 22 17Z','#8e6544',edge)+sh('M17 22L29 20 32 23 35 20 47 22 44 29 35 30 32 27 29 30 20 29Z','#6e4694',edge)+eyeSlits('#e6def0')+sh('M28 34Q32 37 36 34','none',edge,1.5)+sh('M49 22Q65 40 49 58M49 22L49 58','none','#ca9b61',3)+sh('M49 22V58','none','#e2e3ec',.9)+sh('M39 42H60L56 39M60 42L56 45','none','#c4b8dc',1.8);
 } else { // Hulk: broad green hands and purple shorts.
  s=sh('M21 35Q10 35 8 46L7 55Q11 61 19 55L22 48 22 61H31L32 53 35 61H44V47L47 55Q55 61 58 54L56 44Q53 36 43 35Z','#71bc64',edge,2.1)+sh('M22 49Q32 52 43 49L45 61H35L32 56 30 61H20Z','#7952a0',edge)+sh('M12 50L18 51M46 51L53 50','none','#3f854f',1.2)+sh('M14 25Q13 8 32 7Q51 8 50 25L48 35Q42 43 32 43Q22 43 16 35Z','#80c96c',edge,2)+sh('M13 21L15 10 20 5 25 8 30 3 36 7 42 4 49 10 51 21 43 18 38 22 32 18 26 21 20 18Z','#283b36',edge,1.5)+sh('M19 24L28 26M45 24L36 26','none','#38563c',2.2)+cir(25,28,2.2,edge)+cir(39,28,2.2,edge)+sh('M27 35Q32 38 37 35','none',edge,1.8)+sh('M26 43L32 46 38 43','none','#4f9d55',1.6);
 }
 return '<g class="theme-mascot hero-mascot token-face token-character character-marvel-'+i+'">'+s.replace(/class="token-face"/g,'class="hero-expression"')+'</g>';
}
function animalEars(i,fur,edge){
 if(i===0)return ell(22,12,7,15,fur,edge)+ell(42,12,7,15,fur,edge)+ell(22,12,3,10,'#e5a5a9')+ell(42,12,3,10,'#e5a5a9');
 if(i===1||i===2)return sh('M12 24L11 3 29 15M35 15L53 3 52 24',fur,edge,2)+sh('M15 9L19 19 25 16M49 9L45 19 39 16',i===2?'#c6cbd0':'#e4aa93',edge,.7);
 if(i===3)return ell(18,15,8,11,fur,edge)+ell(46,15,8,11,fur,edge)+ell(18,15,4,6,'#edc3a3')+ell(46,15,4,6,'#edc3a3');
 if(i===4)return cir(12,21,10,fur,edge)+cir(52,21,10,fur,edge)+cir(12,21,6,'#e0b0b7')+cir(52,21,6,'#e0b0b7');
 return cir(16,16,8,fur,edge)+cir(48,16,8,fur,edge)+cir(16,16,4,'#d7ad91')+cir(48,16,4,'#d7ad91');
}
function woodland(color,i){
 var fur=['#f1e6d3','#cb8052','#9aa8b2','#c09463','#a5abb4','#a17c5c'][i],muzzle=['#fff2df','#f4e3bf','#f2f2eb','#f2dbb8','#e3e1dd','#e2c8a9'][i],edge='#514a42',cloth=mix(color,'#e3ceac',.18);
 var tails=['',sh('M43 52Q57 39 61 50Q64 61 43 61Z',fur,edge)+sh('M54 46Q61 45 62 51Q61 57 54 58Z',muzzle,edge,.8),
 sh('M43 55Q57 43 57 51Q61 63 44 62Z',fur,edge)+sh('M53 48Q59 47 59 54L54 57Z',muzzle,edge,.8),
 sh('M42 54Q46 35 57 37Q64 38 61 48Q59 61 44 61Z',fur,edge)+sh('M49 49Q54 41 57 42','none','#edc99f',2),'',''][i];
 var outfit=i%2===0?sh('M22 40L16 58H48L42 40Z',cloth,edge)+sh('M25 40L24 49H40L39 40M24 49L21 57H43L40 49','#f8e9ca',edge,.85):sh('M21 40L17 50 21 60H30L32 52 34 60H43L47 50 43 40Z',cloth,edge)+sh('M25 41L32 46 39 41M27 46V54H37V46','#f7e9ca',edge,.85);
 var head=ell(32,29,21,18,fur,edge,2),patch=i===1?sh('M13 29Q22 22 32 36Q42 22 51 29Q48 45 32 46Q16 45 13 29Z',muzzle,edge,.65):
 i===2?sh('M17 20Q24 18 27 26L32 16 37 26Q40 18 47 20L49 35Q45 46 32 46Q19 46 15 35Z',muzzle,edge,.75):ell(32,35,12,9,muzzle);
 var nose=i===4?ell(32,32,4,6,'#4e4c4a',edge,.8):ell(32,32,2.8,2,'#8c6259',edge,.5);
 return '<g class="theme-mascot woodland-mascot token-character character-sylvanian-'+i+'">'+tails+ell(32,48,16,15,fur,edge)+ell(22,60,7,3.5,fur,edge)+ell(42,60,7,3.5,fur,edge)+outfit+ell(14,48,4.2,7.5,fur,edge)+ell(50,48,4.2,7.5,fur,edge)+animalEars(i,fur,edge)+head+patch+face(32,29,edge,'#d9a3a1')+nose+cir(29,47,1.1,'#ac8f5e')+cir(35,47,1.1,'#ac8f5e')+'</g>';
}
function festive(color,i){
 var e='#384249',s='';
 if(i===0){ // Snowman
  s=ell(32,49,18,15,'#e5eff1',e)+ell(32,26,17,15,'#f4f7f2',e)+rect(22,5,20,15,2,'#52657c',e)+rect(18,16,28,4,2,'#53677b',e)+rect(23,13,18,4,0,'#a54955')+sh('M16 36Q32 40 48 36L46 43 37 42 41 54 34 55 30 43 18 43Z','#b44956',e)+face(32,25,e,'#cf9b9d')+sh('M30 27L40 29 31 31Z','#eb9d51',e,.8)+cir(30,48,2,e)+cir(32,55,2,e)+sh('M15 44L7 34M49 45L57 34','none','#926b46',2.2);
 } else if(i===1){ // Santa
  s=ell(32,48,19,15,'#b93342',e)+sh('M16 52H48L46 61H35L32 56 29 61H18Z','#be3844',e)+rect(16,51,32,5,1,'#30343e',e)+rect(28,50,8,7,1,'#dfb65e',e)+ell(32,28,18,19,'#efc1a0',e)+sh('M12 23Q12 10 25 7Q39 0 51 14L47 22Z','#c23a46',e)+cir(50,13,5,'#eee9df',e)+rect(13,18,37,8,4,'#f5f2e7',e)+sh('M14 31Q20 36 23 32Q28 29 32 35Q36 29 41 32Q48 36 50 31Q49 48 32 48Q15 48 14 31Z','#f2efdf',e)+face(32,28,e,'#d98d8d')+ell(32,34,4,3,'#e8af98');
 } else if(i===2){ // Ice penguin
  s=ell(32,40,22,23,'#334d6b',e)+ell(32,46,16,17,'#e8eff3',e)+sh('M13 37Q3 45 11 55L18 48M51 37Q61 45 53 55L46 48','#344f70',e)+ell(32,23,19,16,'#3a5575',e)+ell(24,25,9,10,'#e6eef4')+ell(40,25,9,10,'#e6eef4')+cir(25,24,2.2,e)+cir(39,24,2.2,e)+sh('M28 30L36 30 32 34Z','#e8ae54',e,.8)+ell(23,60,8,3.2,'#e8ae54',e)+ell(41,60,8,3.2,'#e8ae54',e)+sh('M15 35Q32 40 49 35L47 43 38 42 43 52 36 54 30 43 17 43Z',color,e)+sh('M17 15Q19 2 32 3Q45 2 47 15Z','#68c5ee',e)+rect(16,12,32,6,3,'#c4e7f2',e)+cir(32,4,4,'#eef5f2',e);
 } else if(i===3){ // Gingerbread and golden icing.
  s=sh('M23 36Q12 33 6 40Q4 47 14 48L20 44 20 59Q20 65 29 62L32 54 35 62Q44 65 44 59V44L50 48Q60 47 58 40Q52 33 41 36Z','#c99153',e,2)+cir(32,22,18,'#d7a262',e,2)+face(32,22,e,'#e09288')+sh('M17 14Q23 11 27 13M37 13Q41 11 47 14M10 42L15 45M49 45L54 42M22 58L28 59M36 59L42 58','none','#f3e5ca',2.4)+cir(32,43,3,'#f0d477',e,.7)+cir(32,51,3,'#b65c53',e,.7)+sh('M25 34L32 38 39 34 39 40 32 38 25 40Z','#d76357',e,1);
 } else if(i===4){ // Nutcracker
  s=littleBody('#9d70bd','#e7d5bc','#463d56',e)+rect(19,38,26,14,2,'#835baa',e)+sh('M20 40L44 40M20 45L44 45M20 50L44 50','none','#e5c071',1.7)+cir(25,42,1.4,'#f2d189')+cir(39,42,1.4,'#f2d189')+rect(18,17,28,23,6,'#edc3a1',e)+rect(16,5,32,16,2,'#674b88',e)+rect(15,18,34,5,1,'#dfb86e',e)+sh(star(32,12,5),'#edce7f',e,.6)+cir(25,26,2,e)+cir(39,26,2,e)+sh('M22 32Q27 29 32 33Q37 29 42 32L39 36 32 34 25 36Z','#f0e2d0',e)+rect(27,36,10,7,1,'#5e3a35',e,.8)+sh('M29 37V42M32 37V42M35 37V42','none','#eae5da',.8);
 } else { // Elf
  s=littleBody('#77a954','#dbbd79','#774b35',e)+sh('M19 38L23 43 28 39 32 44 37 39 41 43 45 38Z','#f2cf65',e)+rect(21,51,22,5,1,'#63503e',e)+rect(29,50,7,7,1,'#e6c46c',e)+sh('M15 23L6 19 8 30 17 33M49 23L58 19 56 30 47 33','#e9ba96',e)+ell(32,26,17,18,'#efc1a0',e)+sh('M14 22Q15 8 27 6Q35 3 48 4L43 14 48 22 32 19Z','#70a656',e)+cir(48,5,4,'#e9c77c',e)+sh('M14 20L21 25 27 20 32 25 38 20 44 25 50 20','none','#d5b95f',3)+face(32,28,e,'#dd9b9b');
 }
 return '<g class="theme-mascot festive-mascot token-face token-character character-festive-'+i+'">'+s.replace(/class="token-face"/g,'class="festive-expression"')+'</g>';
}
function cats(color,i){
 var fur=['#f0e8dd','#e6a45e','#8b9fad','#e9d5b8','#3d4658','#f1e5d6'][i],patch=['#c5c7c5','#a76730','#647b91','#78584c','#788096','#b77b4e'][i],edge='#39404b',muzzle=i===4?'#5e6777':i===3?'#ac8a72':mix(fur,'#fff1d3',.56);
 return '<g class="theme-mascot cat-mascot token-character character-cats-'+i+'"><path d="M44 52Q60 43 54 33Q52 30 49 34" fill="none" stroke="'+edge+'" stroke-width="7" stroke-linecap="round"/><path d="M44 52Q60 43 54 33Q52 30 49 34" fill="none" stroke="'+fur+'" stroke-width="4.5" stroke-linecap="round"/>'+
 '<ellipse cx="32" cy="48" rx="15.5" ry="15" fill="'+fur+'" stroke="'+edge+'" stroke-width="2"/>'+
 '<ellipse cx="24" cy="60" rx="7" ry="3.5" fill="'+muzzle+'" stroke="'+edge+'" stroke-width="1.4"/><ellipse cx="40" cy="60" rx="7" ry="3.5" fill="'+muzzle+'" stroke="'+edge+'" stroke-width="1.4"/>'+
 '<path d="M19 39Q31 48 45 39L42 47 32 51 22 47Z" fill="'+color+'" stroke="'+edge+'" stroke-width="1.7"/><path d="M32 47L38 57 29 52Z" fill="'+mix(color,'#e8c98c',.18)+'" stroke="'+edge+'" stroke-width="1.2"/>'+
 '<path d="M13 22L10 4Q11 1 14 3L28 14 36 14 50 3Q53 2 54 5L51 23Q55 29 52 37Q47 45 32 45Q17 45 12 37Q9 29 13 22Z" fill="'+fur+'" stroke="'+edge+'" stroke-width="2.1" stroke-linejoin="round"/>'+
 '<path d="M14 10L22 17 16 21Z M50 10L48 21 42 17Z" fill="#e8aaa9"/>'+
 (i===0?sh('M13 25L8 31 13 35 8 39 15 40 19 45 32 48 45 45 49 40 56 39 51 35 56 31 51 25',fur,edge,1.5):i===1?'<path d="M22 12L27 20 32 14 37 20 42 12" fill="none" stroke="'+patch+'" stroke-width="2.6" stroke-linecap="round"/><path d="M14 27L20 29M14 32L20 33M50 27L44 29M50 32L44 33" stroke="'+patch+'" stroke-width="2.2" stroke-linecap="round"/>':i===2?'':i===3?ell(32,30,16,12,patch):i===4?'':sh('M32 14Q44 12 50 22L46 29Q34 27 32 14Z',patch,edge,.65)+sh('M14 23Q22 19 26 26L21 33 13 31Z','#4c4b50',edge,.65))+
 '<ellipse cx="32" cy="34" rx="12" ry="8" fill="'+muzzle+'"/><ellipse cx="24" cy="28" rx="2.5" ry="3.2" fill="'+(i===4?'#efc570':i===3?'#66b8e3':edge)+'"/><ellipse cx="40" cy="28" rx="2.5" ry="3.2" fill="'+(i===4?'#efc570':i===3?'#66b8e3':edge)+'"/><path class="token-face" d="M29 32L35 32 32 35Q29 38 26 36M32 35Q35 38 38 36" fill="#c27c7c" stroke="'+edge+'" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 30L19 32M8 36L19 35M56 30L45 32M56 36L45 35" stroke="'+edge+'" stroke-width="1.35" stroke-linecap="round"/></g>';
}
function tokenArt(id,color,index){
 id=tokenId(id);color=safeColor(color);index=safeIndex(index);
 return id==='marvel'?hero(color,index):id==='cats'?cats(color,index):id==='sylvanian'?woodland(color,index):id==='festive'?festive(color,index):'';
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
 return '<svg class="theme-preview theme-token-preview" data-theme-preview="'+id+'" data-character="'+characterName(id,index)+'" viewBox="0 0 96 96" aria-hidden="true" focusable="false">'+p+'</svg>';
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
return {boards:boards,tokens:tokens,characterName:characterName,boardId:boardId,tokenId:tokenId,board:board,tokenArt:tokenArt,tokenPreview:tokenPreview,boardPreview:boardPreview,decor:decor,inlay:inlay};
});
