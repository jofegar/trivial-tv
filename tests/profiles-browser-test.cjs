/* Actual Chromium localStorage persists after browser closure, not just reload. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const source=fs.readFileSync(path.join(__dirname,'..','profiles.js'));
const server=http.createServer((req,res)=>{
 if(req.url==='/profiles.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(source);}
 else{res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><script src="/profiles.js"></script><p>Perfil local</p>');}
});
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'trivial-profile-test-'));
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const launch=()=>chromium.launchPersistentContext(dir,{executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  browser=await launch();
  let page=browser.pages()[0];await page.goto(url);
  const old=await page.evaluate(()=>{
   localStorage.setItem('trivial-tv-v2',JSON.stringify({version:2,players:[{name:'Alex'},{name:'Ana'}],used:{}}));
   const P=TriviaProfiles;
   P.saveSettings({names:['Alex','Ana','Marta'],count:3,mode:'friends',seconds:30,solo:'score',boardTheme:'marvel',tokenThemes:['cats','marvel','sylvanian','classic','festive','marvel']});
   const g={mode:'quick',profileGameId:P.newGameId(),startedAt:Date.now()-40000,finishedAt:Date.now(),players:[{name:'Alex',score:10,attempts:[12],correct:[10],pieces:[]},{name:'Ana',score:8,attempts:[12],correct:[8],pieces:[]}]};
   if(!P.recordGame(g,[0]))throw Error('No recorded match');
   return g;
  });
  await page.reload();
  assert.equal(await page.evaluate(()=>TriviaProfiles.loadSettings().names[1]),'Ana');
  assert.equal(await page.evaluate(()=>TriviaProfiles.records().history.length),1);
  await browser.close();browser=null;
  browser=await launch();page=browser.pages()[0];await page.goto(url);
  const fresh=await page.evaluate(g=>({settings:TriviaProfiles.loadSettings(),records:TriviaProfiles.records(),duplicate:TriviaProfiles.recordGame(g,[0]),saved:JSON.parse(localStorage.getItem('trivial-tv-v2'))}),old);
  assert.equal(fresh.settings.count,3);assert.equal(fresh.settings.names[2],'Marta');
  assert.equal(fresh.settings.boardTheme,'marvel');assert.deepEqual(fresh.settings.tokenThemes,['cats','marvel','sylvanian','classic','festive','marvel']);
  assert.equal(fresh.records.profiles.Alex.wins,1);assert.equal(fresh.records.profiles.Ana.total,12);
  assert.equal(fresh.records.history[0].winners[0],'Alex');assert.equal(fresh.duplicate,false);
  assert.equal(fresh.saved.players[0].name,'Alex');assert.equal(fresh.records.history.length,1);
  console.log('OK: real Chromium closes, reopens and retains player names, settings, slot themes, match history, stats, and old saved game.');
 }finally{if(browser)await browser.close();server.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});
