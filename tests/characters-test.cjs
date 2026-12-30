const assert=require('node:assert/strict');
const path=require('node:path');
const T=require('../themes.js');
const {chromium}=require('playwright');
const colors=['#ffffff','#ff5979','#68d7ff','#f9d14e','#bd9bfa','#b7ed62'];
const names={
 marvel:['Caballero Luna','Iron Man','Capitán América','Thor','Ojo de Halcón','Hulk'],
 cats:['Persa blanco','Atigrado naranja','Azul ruso','Siamés','Gato negro','Calicó'],
 sylvanian:['Conejito','Zorrito','Husky','Ardilla','Koala','Osito'],
 festive:['Muñeco de nieve','Papá Noel','Pingüino de invierno','Galleta de jengibre','Cascanueces','Elfo de Navidad']
};
for(const [id,expected] of Object.entries(names)){
 assert.deepEqual(colors.map((c,i)=>T.characterName(id,i)),expected);
 const sameColor=colors.map((c,i)=>T.tokenArt(id,'#ffffff',i));
 assert.equal(new Set(sameColor).size,6,'Six silhouettes, not recolours');
 assert(sameColor.every((s,i)=>s.includes('character-'+id+'-'+i)));
 assert(colors.every((c,i)=>T.tokenPreview(id,c,i).includes('data-character="'+expected[i]+'"')));
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false})));
 await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
 await page.click('[data-mode="classic"]');await page.click('[data-setting="count"][data-value="6"]');await page.click('[data-token-slot="1"]');
 for(const id of Object.keys(names)){
  await page.click('[data-theme-id="'+id+'"]');
  assert.deepEqual(await page.locator('.collection-card b').allTextContents(),names[id]);
  assert.equal(await page.locator('.collection-card .token-character').count(),6);
  await page.click('#showCollection');assert.equal(await page.evaluate(()=>document.activeElement.id),'collectionBack');await page.locator('.collection-preview').screenshot({path:'/tmp/trivial37-'+id+'.png'});await page.click('#collectionBack');assert.equal(await page.evaluate(()=>document.activeElement.dataset.themeId),id);
 }
 // All six seats choose an independent theme, including festive. Collection displays all six variants.
 const selections=['sylvanian','marvel','sylvanian','marvel','cats','festive'];
 for(let i=0;i<6;i++){await page.click('[data-theme-player="'+i+'"]');await page.click('[data-theme-id="'+selections[i]+'"]');assert.equal(await page.locator('[data-theme-id="'+selections[i]+'"] .character-label').innerText(),names[selections[i]][i]);}
 await page.click('#themeBack');assert.equal(await page.locator('[data-token-slot]').count(),6);
 await page.click('#start');await page.waitForSelector('#roll');
 let state=await page.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-v2')));
 assert.deepEqual(state.players.map(x=>x.theme),selections);
 for(let i=0;i<6;i++){assert.equal(await page.locator('#board-token-'+i+' .character-'+selections[i]+'-'+i).count(),1);assert.equal(await page.locator('.studio-score .player .character-'+selections[i]+'-'+i).count(),1);}
 await page.screenshot({path:'/tmp/trivial37-mixed.png'});
 await page.reload();if(!await page.locator('#resume').count())console.log('Resume diagnostics:',await page.evaluate(()=>({game:!!localStorage.getItem('trivial-tv-v2'),head:document.body.innerText.slice(0,350),profiles:typeof TriviaProfiles,themes:typeof TriviaThemes,gameLoaded:typeof TrivialTest})),errors);await page.click('#resume');
 assert.equal(await page.locator('#board-token-5 .character-festive-5').count(),1);
 assert.deepEqual(errors,[]);
 await browser.close();console.log('OK: 24 individual named figures, full-roster previews, six independent themes, board and markers, resume.');
})().catch(e=>{console.error(e);process.exit(1);});
