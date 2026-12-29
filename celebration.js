/* Original wedge mascot: simple vector artwork, category-specific props and
   one brief CSS animation, independent of the board camera. */
(function(root,factory){root.TriviaCelebration=factory();})(window,function(){
'use strict';
function e(s){return String(s).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];});}
var props=[
 '<circle cx="60" cy="60" r="37" fill="#102c48" stroke="currentColor" stroke-width="5"/><path d="M23 60h74M31 40h58M31 80h58M60 23c-25 16-25 58 0 74M60 23c25 16 25 58 0 74" fill="none" stroke="currentColor" stroke-width="3"/><path d="M60 23v74" stroke="currentColor" stroke-width="3"/>',
 '<path d="M30 22h60v9H30zM30 89h60v9H30zM36 31c0 20 9 23 24 29-15 6-24 9-24 29h48c0-20-9-23-24-29 15-6 24-9 24-29z" fill="#17283c" stroke="currentColor" stroke-width="4"/><path d="M42 42h36L60 57zM43 83l17-19 17 19z" fill="currentColor"/>',
 '<path d="M60 22c26 0 43 23 39 44-3 15-16 20-25 12-10-8-17-2-14 8 4 15-17 18-31 6-24-21-9-70 31-70Z" fill="#213047" stroke="currentColor" stroke-width="4"/><circle cx="48" cy="42" r="7" fill="#46bdeb"/><circle cx="69" cy="37" r="7" fill="#ffd05a"/><circle cx="85" cy="51" r="7" fill="#ff81b1"/><circle cx="36" cy="62" r="7" fill="#65db92"/><path d="M80 90l23-35" stroke="currentColor" stroke-linecap="round" stroke-width="7"/>',
 '<g fill="none" stroke="currentColor" stroke-width="4"><ellipse cx="60" cy="60" rx="43" ry="15"/><ellipse cx="60" cy="60" rx="43" ry="15" transform="rotate(60 60 60)"/><ellipse cx="60" cy="60" rx="43" ry="15" transform="rotate(-60 60 60)"/></g><circle cx="60" cy="60" r="10" fill="currentColor"/>',
 '<path d="M25 46h70v48H25z" fill="#16293f" stroke="currentColor" stroke-width="4"/><path d="M25 46l-4-17 67-16 4 17z" fill="currentColor"/><path d="M43 24l13 15m11-21 13 15" stroke="#16293f" stroke-width="6"/><path d="M53 59l22 10-22 12z" fill="currentColor"/>',
 '<circle cx="60" cy="60" r="40" fill="#fff5df" stroke="currentColor" stroke-width="5"/><path d="M60 42l17 12-7 20H50l-7-20zM60 20l-8 12 8 10 8-10zM22 48l15 5 6 1-3-15-13-5zM98 48l-15 5-6 1 3-15 13-5zM36 91l2-15 12-2 5 15-7 9zM84 91l-2-15-12-2-5 15 7 9z" fill="#17283c" stroke="#17283c" stroke-width="2"/>'
];
function mascot(p,cats,playerColor){
 var pie=cats.map(function(c,i){var a=(-90+i*60)*Math.PI/180,b=a+Math.PI/3;return '<path d="M80 76 L'+(80+37*Math.cos(a))+' '+(76+37*Math.sin(a))+' A37 37 0 0 1 '+(80+37*Math.cos(b))+' '+(76+37*Math.sin(b))+'Z" fill="'+(p.pieces.indexOf(i)>=0?c.color:'#25364b')+'" stroke="#b9c9df" stroke-width="2"/>';}).join('');
 return '<svg class="mascot-art" viewBox="0 0 160 160" aria-hidden="true"><path d="M49 129l-13 18M111 129l12 18M34 77l-19 15M126 77l19 15" fill="none" stroke="#eff4ff" stroke-width="10" stroke-linecap="round"/><ellipse cx="80" cy="83" rx="58" ry="58" fill="#0b182c" stroke="#eff4ff" stroke-width="3"/><circle cx="80" cy="76" r="53" fill="'+playerColor+'" stroke="#fff4e0" stroke-width="3"/><circle cx="80" cy="76" r="42" fill="#17273c"/>'+pie+'<circle cx="80" cy="76" r="21" fill="#fff7e2" stroke="#20324a" stroke-width="2"/><circle cx="73" cy="72" r="3" fill="#18283c"/><circle cx="87" cy="72" r="3" fill="#18283c"/><path d="M73 80q7 9 14 0" fill="none" stroke="#18283c" stroke-width="2.5" stroke-linecap="round"/></svg>';
}
function show(app,award,players,cats,colors,reduced){
 if(!award||!players[award.player]||!cats[award.cat])return;var p=players[award.player],c=cats[award.cat],idx=award.cat;
 var el=document.createElement('div');el.className='wedge-celebration theme-'+c.id+(reduced?' reduced-celebration':'');el.style.setProperty('--award',c.color);el.setAttribute('role','status');
 el.innerHTML='<div class="celebration-title">'+(p.pieces.length===6?'¡QUESO COMPLETO!':'¡QUESITO CONSEGUIDO!')+'</div><div class="celebration-stage"><div class="award-spark spark-one">✦</div><div class="award-spark spark-two">✦</div><div class="award-spark spark-three">✧</div><div class="celebration-mascot">'+mascot(p,cats,colors[award.player])+'</div><div class="celebration-prop"><svg viewBox="0 0 120 120" aria-hidden="true">'+props[idx]+'</svg></div></div><div class="celebration-category">'+e(c.name)+'</div><div class="celebration-player">'+e(p.name)+' · '+p.pieces.length+' / 6</div>';
 app.appendChild(el);setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},2150);
}
return {show:show};
});
