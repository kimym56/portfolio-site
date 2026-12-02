import { readFile, writeFile } from "node:fs/promises";
import { assemble } from "./vendor/build.mjs";

const source = await readFile("scripts/hci/research/replay.js", "utf8");
// Keep Hairline's engine and bench intact. Signal colors carry the demo's semantics.
const palette = `<style>
  [data-signal="cursor"] { stroke:#79cf8b !important }
  [data-signal="gaze"] { stroke:#c798ee !important }
  :root[data-theme="light"] [data-signal="cursor"] { stroke:#26783a !important }
  :root[data-theme="light"] [data-signal="gaze"] { stroke:#8c4db8 !important }
</style>`;
for (const name of ["planar", "isometric", "comparison"]) {
  const figure = source.replace('const LAYOUT = "comparison";', `const LAYOUT = "${name}";`);
  const html = assemble(figure).replace("</head>", `${palette}</head>`);
  await writeFile(`public/media/hci-lab/research/${name}.html`, html);
}
console.log("Built source-based HCI redraws at /media/hci-lab/research/index.html");
