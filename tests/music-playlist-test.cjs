const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 SamsungBrowser/3.0'});
  const errors=[],requested=[];page.on('pageerror',err=>errors.push(String(err)));page.on('request',req=>{if(/\/audio\/music\/.*\.mp3/.test(req.url()))requested.push(req.url());});
  await page.addInitScript(()=>{if(!localStorage.getItem('trivial-tv-settings-audio-v1'))localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({music:true,voice:false,effects:false}));});
  const url=process.env.TEST_URL||'http://127.0.0.1:8765/';
  await page.goto(url);assert.equal(requested.length,0,'No song loads before user interaction');
  await page.click('[data-mode="quick"]');
  const current=async()=>{
   await page.waitForFunction(()=>{const a=document.getElementById('backgroundMusic'),d=GameAudio.diagnostics();return d.musicTrack&&a.currentSrc.includes('/'+d.musicTrack+'.mp3')&&a.readyState>=2&&a.duration>=45&&!a.paused&&a.currentTime>.025;},{},{timeout:20000});
   return page.evaluate(()=>({name:GameAudio.diagnostics().musicTrack, count:GameAudio.diagnostics().musicTrackCount,style:GameAudio.diagnostics().musicStyle,duration:backgroundMusic.duration,compat:GameAudio.compatibilityEnabled(),players:[...document.querySelectorAll('audio')].filter(a=>!a.paused).length}));
  };
  const names=[],styles=[];
  for(let n=0;n<42;n++){
   const track=await current();assert.equal(track.count,40);assert(track.compat);assert(track.duration<100);assert.equal(track.players,1);if(n)assert.notEqual(names[n-1],track.name);names.push(track.name);styles.push(track.style);
   if(n===4){
    await page.reload();await page.click('[data-mode="quick"]');
   }else if(n===8){
    await page.click('#settingsButton');await page.click('#musicNext');await page.click('#closeSettings');
   }else if(n<41){
    await page.evaluate(()=>{backgroundMusic.dispatchEvent(new Event('ended'));});
   }
  }
  assert.equal(new Set(names.slice(0,40)).size,40,'All songs must play once, even across a reload');
  assert(styles.slice(1,40).every((style,i)=>style!==styles[i]),'Styles alternate throughout the full mixed cycle');
  await page.click('#settingsButton');
  assert(await page.locator('#musicNow').textContent().then(s=>s.includes(names[41].replace(/-/g,' '))));
  await page.click('#musicToggle');assert(await page.evaluate(()=>backgroundMusic.paused));assert(await page.locator('#musicNext').isDisabled());
  await page.click('#musicToggle');await page.waitForFunction(()=>!backgroundMusic.paused);assert.equal(await page.evaluate(()=>GameAudio.diagnostics().musicTrack),names[41]);
  // Keep only the two dark pieces, then also enable the epic collection.
  for(const style of ['clasica','anime','deporte','fantasia','oscura','epica'])await page.locator('[data-music-style="'+style+'"]').click();
  assert.equal(await page.evaluate(()=>GameAudio.diagnostics().musicEligibleCount),2);
  assert(await page.locator('[data-music-style="lugubre"]').isDisabled(),'At least one style must remain active');
  await page.click('#closeSettings');const bleak=[];
  for(let i=0;i<5;i++){const t=await current();assert.equal(t.style,'lugubre');if(i)assert.notEqual(bleak[i-1],t.name);bleak.push(t.name);if(i<4)await page.evaluate(()=>backgroundMusic.dispatchEvent(new Event('ended')));}
  assert.equal(new Set(bleak.slice(0,2)).size,2);
  await page.click('#settingsButton');await page.locator('[data-music-style="epica"]').click();await page.click('#closeSettings');
  const mixed=[],mixedStyles=[];
  for(let i=0;i<4;i++){const t=await current();mixed.push(t.name);mixedStyles.push(t.style);if(i<3)await page.evaluate(()=>backgroundMusic.dispatchEvent(new Event('ended')));}
  assert.equal(new Set(mixed).size,4);assert(mixedStyles.slice(1).every((v,i)=>v!==mixedStyles[i]));
  await page.reload();await page.click('[data-mode="quick"]');await current();assert.deepEqual(await page.evaluate(()=>GameAudio.diagnostics().musicStyles),['lugubre','epica']);
  assert.equal(await page.evaluate(()=>GameAudio.diagnostics().musicEligibleCount),4);
  await page.click('#settingsButton');await page.click('#musicAllStyles');assert.equal(await page.evaluate(()=>GameAudio.diagnostics().musicEligibleCount),40);await page.click('#closeSettings');
  assert.deepEqual(errors,[]);
  // Upgrade a v4.6 in-progress cycle: unplayed old tracks plus all 20 new.
  const legacy=await browser.newPage({viewport:{width:1280,height:720}});
  await legacy.addInitScript(()=>{localStorage.setItem('trivial-tv-music-cycle-v2',JSON.stringify({last:'misterio',bag:['pistas','cuenta-atras']}));localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({music:true,voice:false,effects:false}));});
  await legacy.goto(url);await legacy.click('[data-mode="quick"]');
  await legacy.waitForFunction(()=>GameAudio.diagnostics().musicTrack&&backgroundMusic.duration>45);
  const migration=await legacy.evaluate(()=>JSON.parse(localStorage.getItem('trivial-tv-music-cycle-v3')));
  assert.equal(migration.bag.length,21);assert(!migration.bag.includes('misterio'));assert.equal(new Set(migration.bag.concat(migration.last)).size,22);
  await legacy.close();
  console.log('OK: 40 MP3 reales en Tizen simulado, estilos alternados, filtros y migración persistentes, sin repeticiones, un solo reproductor activo.');console.log(names.join(', '));
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
