// Real-time playback; fake browser clocks don't reliably drive Motion's frame loop.
import { chromium } from 'playwright';
import { mkdir,rename,writeFile } from 'node:fs/promises';
import { fileURLToPath,pathToFileURL } from 'node:url';
import path from 'node:path';
const folder=path.dirname(fileURLToPath(import.meta.url));
const recordings=path.join(folder,'recordings');await mkdir(recordings,{recursive:true});
const browser=await chromium.launch();
async function specimen(){
  const context=await browser.newContext({viewport:{width:1370,height:800},recordVideo:{dir:recordings,size:{width:1370,height:800}}});
  const page=await context.newPage();
  await page.goto(pathToFileURL(path.join(folder,'motion-specimen.html')).href);
  await page.getByRole('button',{name:'Replay Motion component'}).waitFor();
  await page.waitForFunction(()=>!document.querySelector('button').disabled);
  await page.evaluate(async()=>{await Promise.all([0,1,2,3,4,6,7,8,9,10,11,12,13,14].map(i=>new Promise(resolve=>{const img=new Image();img.onload=resolve;img.src='glyphs/'+i+'.png';})));});
  const observed=await page.evaluate(()=>new Promise(resolve=>{
    const started=performance.now(),frames=[];
    window.motionSpecimen.swap();
    function sample(now){
      const get=state=>{const char=document.querySelector('[data-testid="'+state+'"] [data-role-char]');if(!char)return null;const style=getComputedStyle(char);return {transform:style.transform,opacity:style.opacity,filter:style.filter};};
      frames.push({time_s:(now-started)/1000,exit:get('rotating-role-outgoing'),enter:get('rotating-role')});
      if(now-started<1500)requestAnimationFrame(sample);else resolve(frames);
    }requestAnimationFrame(sample);
  }));
  await page.locator('#motion-stage').screenshot({path:path.join(folder,'motion-settled.png')});
  const outgoing=await page.getByTestId('rotating-role-outgoing').count();
  if(outgoing!==0)throw new Error('Motion specimen still has an outgoing label');
  await writeFile(path.join(folder,'motion-observations.json'),JSON.stringify({method:'Real Chromium requestAnimationFrame samples of actual RotatingRole, with reference glyph textures. No fake clock.',frames:observed},null,2));
  const video=page.video();await context.close();await rename(await video.path(),path.join(recordings,'motion-specimen.webm'));
}
async function hero(width){
  const height=width===1440?1000:844;
  const context=await browser.newContext({viewport:{width,height},recordVideo:{dir:recordings,size:{width,height}}});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('section[data-transitioning]')?.getAttribute('data-transitioning')==='true');
  await page.waitForFunction(()=>document.querySelector('section[data-transitioning]')?.getAttribute('data-transitioning')==='false');
  await page.getByRole('heading',{name:'I am a UX Engineer'}).waitFor();
  await page.locator('section[data-transitioning]').screenshot({path:path.join(folder,`hero-${width}-settled.png`)});
  const video=page.video();await context.close();await rename(await video.path(),path.join(recordings,`hero-${width}.webm`));
}
await Promise.all([specimen(),hero(1440),hero(390)]);
await browser.close();console.log(recordings);
