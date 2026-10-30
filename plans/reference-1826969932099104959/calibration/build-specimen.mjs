// Same-text raster specimen: reference glyph textures isolate motion from fonts.
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const folder=path.dirname(fileURLToPath(import.meta.url));
await mkdir(path.join(folder,'glyphs'),{recursive:true});
const slots=[290,362,406,471,510,553,575,649,714,779,805,870,932,955,1016,1084];
const text='Start Deploying';
const glyphs=[];
async function texture(frame,left,width,name){
  const raw=await sharp(path.join(folder,'..','frames',`frame-${String(frame).padStart(4,'0')}.png`)).extract({left,top:250,width,height:210}).greyscale().raw().toBuffer();
  const rgba=Buffer.alloc(raw.length*4);
  for(let p=0;p<raw.length;p++){rgba[p*4]=rgba[p*4+1]=rgba[p*4+2]=255;rgba[p*4+3]=Math.max(0,Math.round((raw[p]-8)*255/247));}
  await sharp(rgba,{raw:{width,height:210,channels:4}}).png().toFile(path.join(folder,'glyphs',name));
}
for(let i=0;i<text.length;i++){
  if(text[i]===' ')continue;
  const width=slots[i+1]-slots[i];
  await texture(27,slots[i],width,`${i}.png`);
  glyphs.push({index:i,left:slots[i],width});
}
// Slow-pass quiet frames differ slightly in glyph baseline/rasterization.
// Match those static states before comparing the held-out motion trajectory.
await texture(199,slots[0],slots[1]-slots[0],'slow-exit-0.png');
await texture(300,slots[0],slots[1]-slots[0],'slow-enter-0.png');
const times=(await readFile(path.join(folder,'..','frame-index.csv'),'utf8')).trim().split('\n').slice(1).map(row=>{const [frame,time]=row.split(',');return {frame:Number(frame),time:Number(time)};});
const model={
  onset:0.474667,stagger:0.05,perspective:672,radius:33.6,originY:104,
  exit:{rotation:[0.32,0,0.13,0.42],opacity:[0.29,0,0.25,0.26],blur:[0.32,0,0.3,0.4],maxBlur:15.68},
  enter:{rotation:[0.29,0.09,0.33,0.23],opacity:[0.34,0.1,0.33,0.27],blur:[0.32,0.09,0.35,0.2],maxBlur:14.56},
};
const baseline={onset:model.onset,stagger:0.05,perspective:500,radius:50.4,originY:104,
  exit:{rotation:[0.32,0,0.4,0.2],opacity:[0.32,0,0.4,0.2],blur:[0.32,0,0.4,0.2],maxBlur:6.72},
  enter:{rotation:[0.32,0,0.4,0.2],opacity:[0.32,0,0.4,0.2],blur:[0.32,0,0.4,0.2],maxBlur:6.72}};
await writeFile(path.join(folder,'model.json'),JSON.stringify({model,baseline},null,2));
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><title>Reference motion calibration</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:20px;background:#171717;color:#eee;font:14px system-ui}h1{font-size:22px}button,select,input{font:inherit}button,select{padding:8px;background:#333;color:#eee;border:1px solid #777;border-radius:5px}input{width:400px;max-width:80vw}.controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.comparison{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}.viewport{aspect-ratio:1370/720;overflow:hidden;position:relative;background:#080808}.stage{position:absolute;width:1370px;height:720px;transform-origin:0 0;background:#080808}.reference{width:100%;height:100%;object-fit:contain}.slot{position:absolute;top:250px;height:210px}.face{position:absolute;inset:0;backface-visibility:hidden;transform-origin:50% 104px -33.6px;width:100%;height:210px}h2{font-size:16px}.sheet{display:flex;width:max-content;gap:4px}.sample{width:90px;position:relative;padding-top:24px}.sample-stage{width:90px;height:210px;position:relative;overflow:hidden;background:#080808}.sample .slot{top:0;left:10px!important}.sample img.reference-crop{position:absolute;left:-280px;top:-250px;max-width:none}#sheet{margin-top:25px;overflow:auto}.hint{color:#aaa;max-width:900px;line-height:1.6}@media(max-width:800px){.comparison{grid-template-columns:1fr}}
</style>
<h1>Reference motion calibration</h1><p class="hint">The specimen uses the original static glyph pixels. This isolates geometry, opacity, blur and timing from font differences. The fitted values are a reconstruction, not recovered source code. Playback covers the first normal-speed wave.</p>
<div class="controls"><button id="play">Play at 1×</button><button id="slow">Play at ⅓×</button><select id="model"><option value="fitted">Fitted motion</option><option value="baseline">Previous motion model</option></select><input id="scrub" aria-label="Reference timestamp" type="range" min="0" max="1.7" step="0.001" value="0.6"><output id="time"></output></div>
<div class="comparison"><div><h2>Original native frame</h2><div class="viewport"><img id="reference" class="reference" alt="Original reference frame"></div></div><div><h2>Same-text specimen</h2><div class="viewport"><div id="stage" class="stage" aria-label="Start Deploying"></div></div></div></div>
<div id="sheet"></div><script>
const glyphs=${JSON.stringify(glyphs)}, times=${JSON.stringify(times)}, fitted=${JSON.stringify(model)}, baseline=${JSON.stringify(baseline)};
const stage=document.querySelector('#stage');let parameters=structuredClone(fitted),playing=false,texturePassage='normal';
function bezier(x,x1,x2){const p=(t,a,b)=>3*(1-t)**2*t*a+3*(1-t)*t*t*b+t**3;let lo=0,hi=1;for(let i=0;i<24;i++){const t=(lo+hi)/2;if(p(t,x1,x2)<x)lo=t;else hi=t;}return p((lo+hi)/2,0,1);}
function progress(t,transition){const [duration,delay,x1,x2]=transition;return bezier(Math.max(0,Math.min(1,(t-delay)/duration)),x1,x2);}
function createGlyph(glyph,parent){const slot=document.createElement('div');slot.className='slot';slot.style.left=glyph.left+'px';slot.style.width=glyph.width+'px';slot.dataset.index=glyph.index;
for(const phase of ['exit','enter']){const face=document.createElement('img');face.className='face';face.src='glyphs/'+(texturePassage==='slow'&&glyph.index===0?'slow-'+phase+'-0':glyph.index)+'.png';face.alt='';face.dataset.phase=phase;slot.append(face);}parent.append(slot);return slot;}
glyphs.forEach(g=>createGlyph(g,stage));
function paint(slot,t){slot.style.perspective=parameters.perspective+'px';for(const face of slot.children){const phase=face.dataset.phase,config=parameters[phase];const p=progress(t,config.rotation);const angle=phase==='exit'?p*90:(p-1)*90;face.style.transformOrigin='50% '+parameters.originY+'px -'+parameters.radius+'px';face.style.transform='rotateX('+angle+'deg)';const opacity=progress(t,config.opacity);face.style.opacity=phase==='exit'?1-opacity:opacity;const blur=progress(t,config.blur);face.style.filter='blur('+(config.maxBlur*(phase==='exit'?blur:1-blur))+'px)';}}
function resize(){stage.style.transform='scale('+stage.parentElement.clientWidth/1370+')';}new ResizeObserver(resize).observe(stage.parentElement);resize();
function seek(time){document.querySelector('#scrub').value=time;document.querySelector('#time').textContent=time.toFixed(3)+' s';let nearest=times[0];for(const frame of times){if(Math.abs(frame.time-time)<Math.abs(nearest.time-time))nearest=frame;}
document.querySelector('#reference').src='../frames/frame-'+String(nearest.frame).padStart(4,'0')+'.png';for(const slot of stage.children)paint(slot,time-parameters.onset-Number(slot.dataset.index)*parameters.stagger);}
document.querySelector('#scrub').oninput=e=>{playing=false;seek(Number(e.target.value));};document.querySelector('#model').onchange=e=>{parameters=structuredClone(e.target.value==='baseline'?baseline:fitted);seek(Number(document.querySelector('#scrub').value));};
function play(speed){playing=false;requestAnimationFrame(()=>{playing=true;const began=performance.now();function tick(now){if(!playing)return;const time=(now-began)/1000*speed;seek(Math.min(1.7,time));if(time<1.7)requestAnimationFrame(tick);else playing=false;}requestAnimationFrame(tick);});}
document.querySelector('#play').onclick=()=>play(1);document.querySelector('#slow').onclick=()=>play(1/3);
window.calibration={seek,setTexture(passage){texturePassage=passage;},setParameters(p){parameters=structuredClone(p);seek(Number(document.querySelector('#scrub').value));},parameters:()=>structuredClone(parameters),
makeSheet(samples){const root=document.querySelector('#sheet');root.innerHTML='';for(const type of ['reference','specimen']){const row=document.createElement('div');row.className='sheet';for(const sample of samples){const cell=document.createElement('div');cell.className='sample';cell.textContent=sample.time.toFixed(3);const box=document.createElement('div');box.className='sample-stage';if(type==='reference'){const img=document.createElement('img');img.className='reference-crop';img.src='../frames/frame-'+String(sample.frame).padStart(4,'0')+'.png';box.append(img);}else{const slot=createGlyph({...glyphs[0],left:10},box);paint(slot,(sample.modelTime??sample.time)-parameters.onset);if(sample.states)for(const face of slot.children){const state=sample.states[face.dataset.phase];if(state)Object.assign(face.style,state);else face.style.opacity=0;}}cell.append(box);row.append(cell);}root.append(row);}return root;}};
seek(0.6);
</script></html>`;
await writeFile(path.join(folder,'specimen.html'),html);
console.log(path.join(folder,'specimen.html'));
