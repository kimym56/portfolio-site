// Fit timing/geometry to the high-contrast portions of measured S profiles.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const folder = path.dirname(fileURLToPath(import.meta.url));
const profiles = JSON.parse(await readFile(path.join(folder, 'glyph-profiles.json'), 'utf8'));
const index = (await readFile(path.join(folder, '..', 'frame-index.csv'), 'utf8')).trim().split('\n');
function bezier(x, x1, y1, x2, y2) {
  const point = (t, a, b) => 3*(1-t)**2*t*a+3*(1-t)*t*t*b+t**3;
  let lo=0, hi=1;
  for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(point(mid,x1,x2)<x)lo=mid;else hi=mid;}
  return point((lo+hi)/2,y1,y2);
}
const samples = profiles.measurements.filter(m => m.frame >= 28 && m.frame <= 46 && ![37,38].includes(m.frame))
  .map(m => ({ time:Number(index[m.frame].split(',')[1]), phase:m.frame<39?'exit':'enter', ...m.primary }));
// Exact projection of a normalized 88px-tall glyph, using local perspective.
function geometry(angle, radius, pivotOffset, perspective) {
  const radians=angle*Math.PI/180, c=Math.cos(radians),s=Math.sin(radians);
  function project(y){const relative=y-pivotOffset;const z=s*relative+radius*(c-1);return pivotOffset+(c*relative-radius*s)*perspective/(perspective-z);}
  const top=project(-44), bottom=project(44);
  return {scaleY:(bottom-top)/88,shiftYpx:(bottom+top)/2};
}
function evaluate(p, details=false){
  const [start,exitDuration,enterDelay,enterDuration,radius,pivot,perspective,exitX1,exitX2,enterX1,enterX2]=p;
  let error=0;const predictions=[];
  for(const sample of samples){
    const duration=sample.phase==='exit'?exitDuration:enterDuration;
    const elapsed=sample.time-start-(sample.phase==='enter'?enterDelay:0);
    const progress=bezier(Math.max(0,Math.min(1,elapsed/duration)),sample.phase==='exit'?exitX1:enterX1,0,sample.phase==='exit'?exitX2:enterX2,1);
    const angle=sample.phase==='exit'?progress*90:(progress-1)*90;
    const prediction=geometry(angle,radius,pivot,perspective);
    error+=((prediction.scaleY-sample.scaleY)*40)**2+(prediction.shiftYpx-sample.shiftYpx)**2;
    if(details)predictions.push({...sample,prediction,angle});
  }
  return details?{error,predictions}:error;
}
let best=[0.466667,0.32,0.08,0.26,34,-10,500,0.4,0.2,0.4,0.2];
let cost=evaluate(best);
const bounds=[[0.43,0.483],[0.18,0.5],[0,0.18],[0.18,0.5],[15,65],[-30,30],[200,2000],[0.05,0.8],[0.05,0.8],[0.05,0.8],[0.05,0.8]];
const increments=[0.008,0.02,0.01,0.02,2,2,100,0.05,0.05,0.05,0.05];
for(const size of [1,0.5,0.25,0.125]){
  let changed=true;
  while(changed){changed=false;for(let axis=0;axis<best.length;axis++)for(const direction of [-1,1]){
    const next=[...best];next[axis]+=increments[axis]*size*direction;
    if(next[axis]<bounds[axis][0]||next[axis]>bounds[axis][1])continue;
    const nextCost=evaluate(next);if(nextCost<cost){best=next;cost=nextCost;changed=true;}
  }}
}
const baseline=[0.466667,0.32,0,0.32,50.4,-10,500,0.4,0.2,0.4,0.2];
const result={
  method:'Least-squares fit to 2D glyph-profile geometry, not source recovery. Rotation ±90 degrees remains a chosen reconstruction. Opacity/blur fitted separately. Only high-contrast phases used; low-contrast crossover omitted.',
  keys:['onset_s','exitDuration_s','enterDelay_s','enterDuration_s','radius_px','pivotOffset_px','perspective_px','exitEase_x1','exitEase_x2','enterEase_x1','enterEase_x2'],
  best,baseline,baselineError:evaluate(baseline),...evaluate(best,true),
};
function fitScalar(phase, property) {
  const group=samples.filter(s=>s.phase===phase);
  const scalarCost=p=>group.reduce((sum,s)=>{
    const progress=bezier(Math.max(0,Math.min(1,(s.time-best[0]-p[1])/p[0])),p[2],0,p[3],1);
    const value=property==='contrast'?(phase==='exit'?1-progress:progress):p[4]*(phase==='exit'?progress:1-progress)*s.scaleY;
    return sum+(value-s[property])**2;
  },0);
  let parameters=[0.3,phase==='enter'?0.09:0,0.3,0.2,property==='contrast'?1:15];
  let error=scalarCost(parameters);
  const limits=[[0.15,0.5],[0,0.16],[0.05,0.8],[0.05,0.8],[property==='contrast'?1:5,property==='contrast'?1:20]];
  for(const scale of [1,0.5,0.25,0.125]){
    let changed=true;
    while(changed){changed=false;for(let axis=0;axis<5;axis++)for(const direction of [-1,1]){
      const next=[...parameters];next[axis]+=direction*scale*[0.02,0.01,0.05,0.05,1][axis];
      if(next[axis]<limits[axis][0]||next[axis]>limits[axis][1])continue;
      const cost=scalarCost(next);if(cost<error){parameters=next;error=cost;changed=true;}
    }}
  }
  return {keys:['duration_s','delay_s','ease_x1','ease_x2','maxBlur_px'],parameters,error};
}
result.scalarFits={};
for(const phase of ['exit','enter'])for(const property of ['contrast','blurSigmaPx'])result.scalarFits[`${phase}_${property}`]=fitScalar(phase,property);
await writeFile(path.join(folder,'trajectory-fit.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({keys:result.keys,best,baselineError:result.baselineError,fittedError:result.error,scalarFits:result.scalarFits},null,2));
