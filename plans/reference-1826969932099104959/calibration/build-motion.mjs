import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const folder=path.dirname(fileURLToPath(import.meta.url));
await build({entryPoints:[path.join(folder,'motion-specimen.tsx')],outfile:path.join(folder,'motion-specimen.js'),bundle:true,minify:true,platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},loader:{'.css':'local-css'}});
await writeFile(path.join(folder,'motion-specimen.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><title>Actual Motion component — matched glyphs</title><link rel="stylesheet" href="motion-specimen.css"><style>
body{margin:0;background:#171717;color:#eee;font:14px system-ui}.controls{height:80px;padding:20px;display:flex;align-items:center;gap:18px}button{padding:10px;font:inherit}a{color:inherit}#motion-stage{position:relative;width:1370px;height:720px;background:#080808;font-size:112px;line-height:1;color:transparent}#motion-stage [data-role-char]{background-repeat:no-repeat}
</style><div id="root"></div><script src="motion-specimen.js"></script></html>`);
console.log(path.join(folder,'motion-specimen.html'));
