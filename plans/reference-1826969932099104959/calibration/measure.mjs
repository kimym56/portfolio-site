// Research artifact. Run from the repository root with node <this file>.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const folder = path.dirname(fileURLToPath(import.meta.url));
const reference = path.dirname(folder);
const region = { left: 293, top: 250, width: 68, height: 210 };
async function profile(frame) {
  const pixels = await sharp(path.join(reference, 'frames', `frame-${String(frame).padStart(4, '0')}.png`))
    .extract(region).greyscale().raw().toBuffer();
  return Float64Array.from({ length: region.height }, (_, y) => {
    let sum = 0;
    for (let x = 0; x < region.width; x++) sum += Math.max(0, pixels[y * region.width + x] - 8);
    return sum;
  });
}
const baseline = await profile(27);
const origin = 108.5; // Absolute baseline glyph center ~358.5px, relative to ROI.
function warped(scale, shift, blur) {
  const line = new Float64Array(region.height);
  for (let y = 0; y < line.length; y++) {
    const source = (y - origin - shift) / scale + origin;
    const index = Math.floor(source), fraction = source - index;
    line[y] = (baseline[index] ?? 0) * (1 - fraction) + (baseline[index + 1] ?? 0) * fraction;
  }
  if (blur < 0.1) return line;
  const radius = Math.ceil(blur * 3);
  const kernel = Array.from({ length: radius * 2 + 1 }, (_, i) => Math.exp(-0.5 * ((i - radius) / blur) ** 2));
  const sum = kernel.reduce((a, b) => a + b, 0);
  return Float64Array.from(line, (_, y) => {
    let value = 0;
    for (let k = -radius; k <= radius; k++) value += (line[y + k] ?? 0) * kernel[k + radius] / sum;
    return value;
  });
}
function score(target, parameters) {
  const template = warped(...parameters);
  let cross = 0, norm = 0, energy = 0;
  for (let y = 0; y < template.length; y++) {
    cross += target[y] * template[y]; norm += template[y] ** 2; energy += target[y] ** 2;
  }
  const opacity = Math.max(0, Math.min(1.15, cross / Math.max(1, norm)));
  return { parameters, opacity, error: energy - 2 * opacity * cross + opacity ** 2 * norm, template };
}
function fit(target, sign) {
  let best = { error: Infinity };
  for (const scale of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
    for (let shift = 0; shift <= 60; shift += 10) {
      for (const blur of [0, 2, 4]) {
        const candidate = score(target, [scale, shift * sign, blur]);
        if (candidate.error < best.error) best = candidate;
      }
    }
  }
  for (const step of [1, 0.5, 0.25, 0.125]) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let axis = 0; axis < 3; axis++) {
        for (const direction of [-1, 1]) {
          const parameters = [...best.parameters];
          parameters[axis] += direction * step * [0.08, 5, 1][axis];
          if (parameters[0] < 0.08 || parameters[0] > 1.1 || parameters[1] * sign < 0 || Math.abs(parameters[1]) > 65 || parameters[2] < 0 || parameters[2] > 8) continue;
          const candidate = score(target, parameters);
          if (candidate.error < best.error) { best = candidate; changed = true; }
        }
      }
    }
  }
  return best;
}
const measurements = [];
for (let frame = 27; frame <= 49; frame++) {
  const target = await profile(frame);
  const primary = fit(target, frame < 39 ? -1 : 1);
  const remaining = Float64Array.from(target, (value, y) => Math.max(0, value - primary.opacity * primary.template[y]));
  const secondary = fit(remaining, frame < 39 ? 1 : -1);
  const summary = item => ({ scaleY: item.parameters[0], shiftYpx: item.parameters[1], blurSigmaPx: item.parameters[2], contrast: item.opacity });
  measurements.push({ frame, primary: summary(primary), secondary: summary(secondary) });
}
await writeFile(path.join(folder, 'glyph-profiles.json'), JSON.stringify({
  method: 'Vertical intensity profiles in S-only ROI; baseline warped with vertical scale/offset and Gaussian blur; contrast least squares. Secondary fit on residual, diagnostic only. This 2D fit does not identify exact CSS geometry.',
  region, origin, measurements,
}, null, 2));
console.log(`${measurements.length} glyph profiles written to ${path.join(folder, 'glyph-profiles.json')}`);
