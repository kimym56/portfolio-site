// Run from the site root: node scripts/hci/export.mjs (requires ffmpeg and WebP CLI tools).
import { chromium } from "playwright";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { assemble } from "./vendor/build.mjs";

const output = resolve("public/media/hci-lab");
await mkdir(output, { recursive: true });
const html = join(output, "hairline-pointing.html");
await writeFile(html, assemble(await readFile("scripts/hci/pointing.js", "utf8")));
const frames = await mkdtemp(join(tmpdir(), "hci-frames-"));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1 });
  await page.clock.install();
  await page.goto(`${pathToFileURL(html)}?theme=dark`);
  await page.addStyleTag({ content: `main { max-width: 802px } .tag { visibility: hidden }
    #stage { width: 800px; height: 640px;
      --hairline-edge: #9a9ca5; --hairline-mid: #62656e;
      --hairline-lo: #3f424b; --hairline-stroke: 1.1; }` });
  await page.clock.runFor(1600);
  const stage = page.locator("#stage");
  const bounds = await stage.boundingBox();
  // The lap starts and ends at rest. Each stop is a fixed point on the screen.
  const stops = [null, [175, 122], [270, 169], [184, 196], null];
  let frame = 0;
  for (const stop of stops) {
    await page.evaluate(({ stop, bounds }) => {
      const stage = document.getElementById("stage");
      stage.dispatchEvent(new PointerEvent(stop ? "pointermove" : "pointerleave", {
        clientX: stop ? bounds.x + stop[0] / 400 * bounds.width : 0,
        clientY: stop ? bounds.y + stop[1] / 320 * bounds.height : 0,
        bubbles: true, pointerType: "mouse",
      }));
    }, { stop, bounds });
    for (let i = 0; i < 32; i++) {
      await page.clock.runFor(50);
      const file = join(frames, `${String(frame++).padStart(4, "0")}.png`);
      await page.screenshot({ path: file, clip: { x: Math.round(bounds.x), y: Math.round(bounds.y), width: 800, height: 640 } });
    }
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "20", "-i", join(frames, "%04d.png"), "-vf", "crop=trunc(iw/2)*2:trunc(ih/2)*2", "-an", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(output, "pointing.mp4")]);
  execFileSync("img2webp", ["-loop", "0", "-lossy", "-q", "82", "-d", "50",
    ...Array.from({ length: frame }, (_, i) => join(frames, `${String(i).padStart(4, "0")}.png`)), "-o", join(output, "pointing.webp")], { stdio: "pipe" });
  execFileSync("cwebp", ["-quiet", "-q", "90", join(frames, "0058.png"), "-o", join(output, "pointing-still.webp")]);
  console.log(`Exported 8-second MP4, animated WebP, still and interactive HTML to ${output}`);
} finally {
  await browser.close();
  await rm(frames, { recursive: true, force: true });
}
