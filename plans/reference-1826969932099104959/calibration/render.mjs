import { chromium } from 'playwright';
import sharp from 'sharp';
import { readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath,pathToFileURL } from 'node:url';
import path from 'node:path';
const folder=path.dirname(fileURLToPath(import.meta.url));
const frames=(await readFile(path.join(folder,'..','frame-index.csv'),'utf8')).trim().split('\n').slice(1).map(row=>{const [frame,time]=row.split(',');return{frame:Number(frame),time:Number(time)};});
const normalSamples=frames.filter(s=>s.frame>=27&&s.frame<=49);
const {model,baseline}=JSON.parse(await readFile(path.join(folder,'model.json'),'utf8'));
const observed=JSON.parse(await readFile(path.join(folder,'motion-observations.json'),'utf8')).frames;
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:2250,height:1150},deviceScaleFactor:1});
await page.goto(pathToFileURL(path.join(folder,'specimen.html')).href);
const results={};
const slowOnset=3.64,slowdown=3;
const slowSamples=normalSamples.map(sample=>{
  const target=slowOnset+slowdown*(sample.time-model.onset);
  const frame=frames.reduce((nearest,frame)=>Math.abs(frame.time-target)<Math.abs(nearest.time-target)?frame:nearest,frames[0]);
  return {...frame,modelTime:model.onset+(frame.time-slowOnset)/slowdown};
});
for(const [passage,samples] of Object.entries({normal:normalSamples,slow:slowSamples})){
results[passage]={};
for(const [name,parameters] of Object.entries(passage==='normal'?{baseline,fitted:model,actualMotion:model}:{baseline,fitted:model})){
  const renderedSamples=name==='actualMotion'?samples.map(sample=>{
    const elapsed=sample.time-model.onset;
    const nearest=observed.reduce((a,b)=>Math.abs(b.time_s-elapsed)<Math.abs(a.time_s-elapsed)?b:a,observed[0]);
    return {...sample,states:{exit:nearest.exit,enter:nearest.enter}};
  }):samples;
  await page.evaluate(({parameters,samples,passage})=>{window.calibration.setTexture(passage);window.calibration.setParameters(parameters);window.calibration.makeSheet(samples);},{parameters,samples:renderedSamples,passage});
  await page.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0));
  const buffer=await page.locator('#sheet').screenshot();
  const boxes=await page.locator('#sheet').evaluate(root=>{
    const origin=root.getBoundingClientRect();
    return [...root.querySelectorAll('.sample-stage')].map(el=>{const box=el.getBoundingClientRect();return{x:Math.round(box.x-origin.x),y:Math.round(box.y-origin.y)};});
  });
  await sharp(buffer).png().toFile(path.join(folder,`${passage}-${name}-aligned.png`));
  const {data,info}=await sharp(buffer).greyscale().raw().toBuffer({resolveWithObject:true});
  const errors=samples.map((sample,i)=>{let error=0;const aBox=boxes[i],bBox=boxes[i+samples.length];for(let y=0;y<210;y++)for(let x=13;x<81;x++){const a=data[(y+aBox.y)*info.width+aBox.x+x],b=data[(y+bBox.y)*info.width+bBox.x+x];error+=(a-b)**2;}return{...sample,mse:error/(68*210)};});
  results[passage][name]={meanMse:errors.reduce((s,e)=>s+e.mse,0)/errors.length,frames:errors};
}
}
await page.evaluate(({model,normalSamples})=>{window.calibration.setTexture('normal');window.calibration.setParameters(model);window.calibration.makeSheet(normalSamples);},{model,normalSamples});
await page.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0));
await page.evaluate(()=>window.calibration.seek(0.616667));
await page.screenshot({path:path.join(folder,'comparison.png')});
await browser.close();
await writeFile(path.join(folder,'render-comparison.json'),JSON.stringify({
  method:'Reference glyph pixels rendered by Chromium using CSS 3D transforms, opacity and blur. MSE in fixed S ROI across 23 native timestamps. Both candidate models share static textures and onset alignment. This is a specimen comparison, not an exact source-code match.',
  slowAlignment:{onset:slowOnset,slowdown,staticExitFrame:199,staticEnterFrame:300},...results,
},null,2));
console.log(JSON.stringify(Object.fromEntries(Object.entries(results).map(([passage,models])=>[passage,Object.fromEntries(Object.entries(models).map(([name,result])=>[name,result.meanMse]))])),null,2));
