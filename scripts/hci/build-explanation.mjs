import { readFile, writeFile } from "node:fs/promises";
import { assemble } from "./vendor/build.mjs";

const source=await readFile("scripts/hci/person-clicking.js","utf8");
const style=`<style>
[data-gaze]{stroke:#c798ee !important}
[data-cursor],[data-pointer]{stroke:#79cf8b !important}
:root[data-theme="light"] [data-gaze]{stroke:#8644b6 !important}
:root[data-theme="light"] [data-cursor],:root[data-theme="light"] [data-pointer]{stroke:#237038 !important}
#stage{--hairline-stroke:1.35}
:root[data-theme="dark"] #stage{--hairline-hi:#f1f2f4;--hairline-edge:#aeb1bb;--hairline-mid:#737987;--hairline-lo:#414753}
</style>`;
await writeFile("public/media/hci-lab/explain/person.html",assemble(source).replace("</head>",`${style}</head>`));
console.log("Built the person-at-a-computer explanation.");
