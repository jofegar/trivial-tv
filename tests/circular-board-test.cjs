const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 for(const [width,height] of [[1920,1080],[1280,720],[1024,768],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0)'});
  await page.addInitScript(()=>localStorage.setItem('trivial-tv-settings-audio-v1',JSON.stringify({voice:false,music:false,effects:false})));
  await page.goto(process.env.TEST_URL||'file://'+path.resolve(__dirname,'../index.html'));
  await page.click('[data-mode="classic"]');await page.click('#start');await page.waitForSelector('#roll');
  const metrics=()=>page.evaluate(()=>{
   const scene=document.querySelector('.board-scene').getBoundingClientRect(),face=document.querySelector('.board-playing-face').getBoundingClientRect(),
   token=document.querySelector('.active-token'),tm=token.getScreenCTM(),p=new DOMPoint(0,0).matrixTransform(tm);
   return {scene:{x:scene.x,y:scene.y,w:scene.width,h:scene.height},face:{x:face.x,y:face.y,w:face.width,h:face.height},token:{x:p.x,y:p.y},scale:Number(document.querySelector('#board-camera').dataset.scale)};
  });
  const a=await metrics();
  assert(Math.abs(a.face.w/a.face.h-1)<.01,'board must be circular on screen');
  assert(a.face.x>=a.scene.x-1&&a.face.y>=a.scene.y-1&&a.face.x+a.face.w<=a.scene.x+a.scene.w+1&&a.face.y+a.face.h<=a.scene.y+a.scene.h+1,'whole circle fits');
  if(width<851)assert(a.face.w/a.scene.w>.80,'mobile uses at least 80% of width');
  await page.click('#zoomBoard');await page.waitForTimeout(380);
  const b=await metrics();
  assert(Math.abs(b.face.w/b.face.h-1)<.01,'zoom retains circular geometry');
  assert(Math.abs(b.token.x-(b.scene.x+b.scene.w/2))<4,'zoom centers active token horizontally');
  assert(Math.abs(b.token.y-(b.scene.y+b.scene.h/2))<4,'zoom centers active token vertically');
  await page.click('#zoomBoard');await page.waitForTimeout(380);assert.equal((await metrics()).scale,1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no horizontal overflow');
  await page.screenshot({path:'/tmp/trivial-round-'+width+'.png'});
  console.log(width+'x'+height+' ratio '+(a.face.w/a.face.h).toFixed(4)+' diameter '+Math.round(a.face.w)+'px; zoom centered');
  await page.close();
 }
 await browser.close();
})().catch(err=>{console.error(err);process.exit(1);});
