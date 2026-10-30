// node scripts/hci/export-demo.mjs /path/to/the/original-1080p-demo.mp4
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const source=process.argv[2];
if(!source) throw new Error("Pass the original 1920×1080 P-CEM demo video.");
const out="public/media/hci-lab/demo", temp=await mkdtemp(join(tmpdir(),"hci-demo-"));
const labels=`<svg width="960" height="920" xmlns="http://www.w3.org/2000/svg">
<path d="M0 0h240v75H0zM0 430h300v75H0z" fill="black"/>
<g font-family="Arial, sans-serif" fill="#ededed"><text x="22" y="48" font-size="42">Person</text><text x="22" y="478" font-size="42">Simulation</text>
<g font-size="25"><text x="300" y="904">Target</text><text x="491" y="904">Mouse</text><text x="697" y="904">Eyes</text></g></g>
<path d="M0 430H960" stroke="#333"/><circle cx="275" cy="896" r="7" fill="white"/>
<path d="M446 896h30" stroke="#79cf8b" stroke-width="4"/><path d="M652 896h30" stroke="#c798ee" stroke-width="4"/></svg>`;
try {
  const overlay=join(temp,"labels.png");await sharp(Buffer.from(labels)).png().toFile(overlay);
  const filter="[0:v]split[h][m];[h]crop=960:430:480:110,setpts=PTS-STARTPTS[h];[m]crop=960:430:480:650,setpts=PTS-STARTPTS[m];[h][m]vstack,pad=960:920:0:0:black[clip];[clip][1:v]overlay=0:0,format=yuv420p[v]";
  execFileSync("ffmpeg",["-y","-loglevel","error","-ss","370","-t","8","-i",source,"-i",overlay,"-filter_complex",filter,"-map","[v]","-t","8","-an","-r","20","-c:v","libx264","-crf","20","-movflags","+faststart",`${out}/comparison.mp4`]);
  execFileSync("ffmpeg",["-y","-loglevel","error","-i",`${out}/comparison.mp4`,"-vf","fps=15,scale=720:690",join(temp,"%03d.png")]);
  const frames=Array.from({length:120},(_,i)=>join(temp,`${String(i+1).padStart(3,"0")}.png`));
  execFileSync("img2webp",["-loop","0","-lossy","-q","85",...frames.flatMap((file,i)=>["-d",String(i%3===2?66:67),file]),"-o",`${out}/comparison.webp`],{stdio:"pipe"});
  execFileSync("cwebp",["-quiet","-q","92",frames[10],"-o",`${out}/still.webp`]);
  await writeFile(`${out}/SOURCE.txt`,"P-CEM exhibition demo: https://youtu.be/b7byH5fBJ10?t=370\nExcerpt: 6:10–6:18. Person above, simulation below, retaining the source's complete task width. Empty top margins are cropped.\nSource timing and trajectories are retained. Labels cover the source's debug text; a legend is added. The source model trace averages 300 runs.\n");
  console.log("Exported the original 6:10–6:18 comparison: MP4, animated WebP and still.");
} finally { await rm(temp,{recursive:true,force:true}); }
