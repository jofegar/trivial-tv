const assert=require('node:assert/strict'), V=require('../variety.js'), path=require('node:path');
const {chromium}=require('playwright');
const q=(id,topic='general')=>({id,q:'¿Cuál?',o:['A','B','C','D'],a:0,topic});
const tiny={sci:[q('one'),q('two'),q('three'),q('four'),q('five')]};
const legacy={used:{sci:['one','one','removed']},question:{id:'two'},variety:[{category:'sci',topic:'general',kind:'text'}]};
let h=V.initHistory(tiny,null,legacy);assert.deepEqual(h.used.sci,['one','two']);
let result=[];for(let i=0;i<3;i++){result.push(V.draw(h,tiny.sci,'sci',{},()=>0).id);h=V.initHistory(tiny,JSON.parse(JSON.stringify(h)),legacy);}
assert.equal(new Set(result).size,3);assert(result.every(x=>!['one','two'].includes(x)));
const nxt=V.draw(h,tiny.sci,'sci',{},()=>0).id;assert.notEqual(nxt,result.at(-1));assert.equal(h.used.sci.length,1);
assert(V.isDate({q:'¿Qué año corresponde al primer alunizaje tripulado?',o:['1968','1969','1970','1971']}));
assert(V.isDate({q:'¿Cuándo alunizó el Apolo 11?',o:['20 de julio de 1969','5 de marzo de 1968','22 de enero de 1970','1 de abril de 1971']}));
assert(V.isDate({q:'¿Cuándo ocurrió?',o:['16/01/1980','2/2/1990','3/3/2000','6/6/2010']}));
assert(!V.isDate({q:'¿Cuántos metros hay en un kilómetro?',o:['1000','1100','1300','2000']}));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{Math.random=()=>.01;localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false}));});
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 const history=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-question-history-v1')));
 const start=async()=>{await page.click('[data-mode="quick"]');await page.click('[data-setting="count"][data-value="1"]');await page.click('#start');await page.waitForSelector('[data-answer]');};
 const answer=async()=>{let s=await stored();await page.click('[data-answer="'+s.question.a+'"]');await page.click('#next');};
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));await start();
 const first=(await stored()).question.id;
 // Simulate upgrading from v3.7 on the TV: only the old saved game exists.
 await page.evaluate(()=>localStorage.removeItem('trivial-tv-question-history-v1'));await page.reload();
 assert((await history()).used.geo.includes(first));
 await start();let seen=[first];for(let i=0;i<12;i++){let id=(await stored()).question.id;assert(!seen.includes(id),'repeated '+id);seen.push(id);await answer();}
 await page.waitForSelector('#finish');await page.click('#finish');assert.equal(await stored(),null);
 await page.reload();await start();let id=(await stored()).question.id;assert(!seen.includes(id));seen.push(id);
 await page.click('#homeButton');await page.reload();await start();id=(await stored()).question.id;assert(!seen.includes(id));seen.push(id);
 const ids=(await history()).used.geo;assert(seen.every(x=>ids.includes(x)));assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(errors,[]);await browser.close();
 console.log('OK: legacy import, entire completed match, abandoned match, reload/restart; '+seen.length+' distinct questions even with identical RNG.');
})().catch(e=>{console.error(e);process.exit(1);});
