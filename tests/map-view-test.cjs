const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const MapView=require('../map-view.js');
global.window={};require('../data/maps.js');
const paths=window.MAP_PATHS;
const real=require('../data/questions.json').geo.filter(q=>q.visual&&q.visual.kind==='map');
assert.equal(real.length,137);
for(const q of real){
 const v=MapView.viewport(q.visual.code,paths),html=MapView.render(q.visual.code,paths);
 assert(v&&v.w>0&&v.w<=720&&v.h>0&&v.y>=0&&v.y+v.h<=360.02,q.id);
 assert(Math.max((v.land.x2-v.land.x1)/v.w,(v.land.y2-v.land.y1)/v.h)>=.2,q.id+' too small');
 assert(html.includes('class="map-target"')&&html.includes('class="map-primary"')&&!html.includes(q.o[q.a]),q.id);
}
const france=MapView.viewport('FRA',paths);assert(france.x>300&&france.x+france.w<450,'Main France viewport excludes isolated overseas fragments');
const fiji=MapView.viewport('FJI',paths);assert(fiji.x+fiji.w>720&&fiji.w<40,'Fiji antimeridian crop');
assert(MapView.render('FJI',paths).includes('map-locator'),'Isolated island locator');
const russia=MapView.viewport('RUS',paths);assert(russia.x+russia.w>720,'Russia across antimeridian');
assert(MapView.viewport('LUX',paths).w<35,'Tiny-country region');
assert.equal(MapView.render('"><script>',paths),'');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false})));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
 await page.click('[data-mode="quick"]');await page.click('#start');await page.waitForSelector('#answer0');
 const orig=await page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 const cases=['GNB','BTN','TGO','FRA','NZL','IDN','RUS','CHL','DOM','COD'].map(code=>real.find(q=>q.visual.code===code));
 cases.push({...real[0],id:'map-fixture-FJI',visual:{kind:'map',code:'FJI'},o:['Fiyi','Nueva Zelanda','Indonesia','Islas Salomón'],a:0});
 cases.push({...real[0],id:'map-fixture-LUX',visual:{kind:'map',code:'LUX'},o:['Luxemburgo','Bélgica','Países Bajos','Alemania'],a:0});
 async function report(){
  return page.evaluate(()=>({
   svg:document.querySelector('.map-primary').getBoundingClientRect().toJSON(),
   target:document.querySelector('.map-primary .map-target').getBoundingClientRect().toJSON(),
   buttons:[...document.querySelectorAll('.answer')].map(e=>({top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom,right:e.getBoundingClientRect().right,height:e.clientHeight,scroll:e.scrollHeight})),
   width:document.documentElement.scrollWidth,next:document.querySelector('#next')?.getBoundingClientRect().bottom
  }));
 }
 for(const q of cases){
  const s=JSON.parse(JSON.stringify(orig));s.question={...q,cat:0};s.stage='question';s.context={kind:'quick',cat:0,active:0,respondent:0,time:0,responses:{},claims:[],bets:{}};
  await page.evaluate(s=>localStorage.setItem('trivial-tv-v2',JSON.stringify(s)),s);await page.reload();await page.click('#resume');await page.waitForSelector('.map-question .map-primary');
  assert.equal(await page.locator('.map-primary .map-target').count(),1);
  assert.equal(await page.locator('.map-primary').getAttribute('aria-label'),'Mapa regional con un país destacado en amarillo');
  assert.equal(await page.locator('.regional-map').innerText().then(x=>x.includes(q.o[q.a])),false);
  for(const [w,h] of [[1920,1080],[1280,720],[390,844]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(60);const r=await report();
   assert(r.svg.height>=(w>=1280?225:165)&&r.svg.width>=(w>=1280?445:270),q.visual.code+' map pane '+JSON.stringify(r));
   assert(r.buttons.length===4&&r.width<=w+1&&r.buttons.every(b=>b.right<=w+1&&b.height>=b.scroll-2),q.visual.code+' answer sizing '+JSON.stringify(r));
   assert(r.buttons.every(b=>b.bottom<=h+2),q.visual.code+' needs scroll '+JSON.stringify(r));
   if(w>=1280)assert(Math.max(r.target.width,r.target.height)>=30,q.visual.code+' target '+JSON.stringify(r));
   if(['BTN','FRA','NZL','FJI','LUX'].includes(q.visual.code))await page.screenshot({path:'/tmp/trivial38-map-'+q.visual.code+'-'+w+'.png'});
  }
  await page.setViewportSize({width:1280,height:720});await page.click('#answer'+q.a);await page.waitForSelector('#next');
  const revealed=await report();assert(revealed.buttons.every(b=>b.bottom<=722)&&revealed.next<=722,q.visual.code+' reveal '+JSON.stringify(revealed));
 }
 assert.deepEqual(errors,[]);await browser.close();console.log('OK: 137 regional maps; real 1080/720/mobile question layouts; small countries/islands, overseas and dateline; answers and feedback fit with no answer labels.');
})().catch(e=>{console.error(e);process.exit(1);});
