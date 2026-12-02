import { expect, it } from "vitest";
import { buildFrameRegions } from "@/lib/character-frame-regions";
import { buildClockSectors, selectClockFrame } from "@/lib/character-pose";
import manifest from "@/public/frames/character-tracking/manifest.json";

it("matches clock selection inside every radial region at all viewport distances", () => {
  const frames = manifest.frames.filter(frame => frame.id !== "center");
  const geometry = { faceX: 1071.06, faceY: 352.2, trackingRadius: 360, width: 1440, height: 1100 };
  const sectors = buildClockSectors(frames);
  const regions = buildFrameRegions(sectors, geometry);
  expect(regions.length).toBeGreaterThan(100);
  let clamped = 0;
  for (const region of regions) {
    for (const polygon of region.polygons) {
      // Convex polygon averages are interior; sample toward each vertex too.
      const center = polygon.reduce((p, v) => ({ x: p.x + v.x / polygon.length, y: p.y + v.y / polygon.length }), { x: 0, y: 0 });
      for (const vertex of polygon) {
        const x = center.x * .2 + vertex.x * .8, y = center.y * .2 + vertex.y * .8;
        expect(selectClockFrame(sectors, Math.atan2(x - geometry.faceX, geometry.faceY - y)).id).toBe(region.frame.id);
        if (Math.abs(x - geometry.faceX) > geometry.trackingRadius || Math.abs(y - geometry.faceY) > geometry.trackingRadius) clamped++;
      }
    }
  }
  expect(clamped).toBeGreaterThan(100);
});
