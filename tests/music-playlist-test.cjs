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
   return page.evaluate(()=>({name:GameAudio.diagnostics().musicTrack, count:GameAudio.diagnostics().musicTrackCount,duration:backgroundMusic.duration,compat:GameAudio.compatibilityEnabled(),players:[...document.querySelectorAll('audio')].filter(a=>!a.paused).length}));
  };
  const names=[];
  for(let n=0;n<22;n++){
   const track=await current();assert.equal(track.count,20);assert(track.compat);assert(track.duration<100);assert.equal(track.players,1);if(n)assert.notEqual(names[n-1],track.name);names.push(track.name);
   if(n===4){
    await page.reload();await page.click('[data-mode="quick"]');
   }else if(n===8){
    await page.click('#settingsButton');await page.click('#musicNext');await page.click('#closeSettings');
   }else if(n<21){
    await page.evaluate(()=>{backgroundMusic.dispatchEvent(new Event('ended'));});
   }
  }
  assert.equal(new Set(names.slice(0,20)).size,20,'All songs must play once, even across a reload');
  await page.click('#settingsButton');
  assert(await page.locator('#musicNow').textContent().then(s=>s.includes(names[21].replace(/-/g,' '))));
  await page.click('#musicToggle');assert(await page.evaluate(()=>backgroundMusic.paused));assert(await page.locator('#musicNext').isDisabled());
  await page.click('#musicToggle');await page.waitForFunction(()=>!backgroundMusic.paused);assert.equal(await page.evaluate(()=>GameAudio.diagnostics().musicTrack),names[21]);
  await page.click('#closeSettings');assert.deepEqual(errors,[]);
  console.log('OK: 20 MP3 reales en Tizen simulado, ciclo completo sin repetir incluso tras recarga, siguiente pista, pausa y reanudación; un solo reproductor activo.');console.log(names.join(', '));
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
