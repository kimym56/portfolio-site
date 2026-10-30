import { readFile, writeFile } from "node:fs/promises";
import { assemble } from "./vendor/build.mjs";

for (const name of ["experiment", "alignment", "distributions"]) {
  const source = await readFile(`scripts/hci/versions/${name}.js`, "utf8");
  await writeFile(`public/media/hci-lab/versions/${name}.html`, assemble(source));
}
console.log("Built three Hairline concepts at /media/hci-lab/versions/index.html");
