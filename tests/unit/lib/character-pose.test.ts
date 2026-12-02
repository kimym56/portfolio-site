import { describe, expect, it } from "vitest";
import trackingManifest from "@/public/frames/character-tracking/manifest.json";
import {
  angleToRingIndex, circularDeadzone, dampAngle, normalizeAngle,
  buildClockSectors, selectClockFrame,
  clampAxis,
  mapPointer,
  dampAxis,
  updateDeadzone,
  selectNearestFrame,
  type PoseFrame,
} from "@/lib/character-pose";

// Synthetic coordinates: these source indices do not annotate the real video.
const frames: PoseFrame[] = [
  { id: "center", src: "/frames/character/center.webp", sourceFrame: 239, yaw: 0, pitch: 0 },
  { id: "up", src: "/frames/character/up.webp", sourceFrame: 30, yaw: 0, pitch: -1 },
  { id: "right", src: "/frames/character/right.webp", sourceFrame: 70, yaw: 1, pitch: 0 },
];

describe("clampAxis", () => {
  it.each([[-2, -1], [-1, -1], [-0.4, -0.4], [0, 0], [0.7, 0.7], [1, 1], [2, 1]])(
    "clamps %s to %s while preserving values inside the range",
    (value, expected) => expect(clampAxis(value)).toBe(expected),
  );
});

describe("mapPointer", () => {
  it("changes yaw alone for horizontal movement", () => {
    expect(mapPointer(50, 0, 100, 100)).toEqual({ yaw: 0.5, pitch: 0 });
  });

  it("changes pitch alone for vertical movement", () => {
    expect(mapPointer(0, -50, 100, 100)).toEqual({ yaw: 0, pitch: -0.5 });
  });

  it("preserves distance along the same ray", () => {
    expect(mapPointer(20, 10, 100, 100)).toEqual({ yaw: 0.2, pitch: 0.1 });
    expect(mapPointer(60, 30, 100, 100)).toEqual({ yaw: 0.6, pitch: 0.3 });
  });

  it("normalizes each axis by its own radius", () => {
    expect(mapPointer(50, 50, 100, 200)).toEqual({ yaw: 0.5, pitch: 0.25 });
  });

  it("clamps both axes in either direction", () => {
    expect(mapPointer(500, -500, 100, 100)).toEqual({ yaw: 1, pitch: -1 });
    expect(mapPointer(-500, 500, 100, 100)).toEqual({ yaw: -1, pitch: 1 });
  });
});

describe("dampAxis", () => {
  it("approaches the target by elapsed time without overshooting", () => {
    expect(dampAxis(0, 1, 0.08, 0.08)).toBeCloseTo(0.6321205588285577, 12);
    expect(dampAxis(1, -1, 0.08, 0.08)).toBeCloseTo(-0.26424111765711533, 12);
    expect(dampAxis(0.4, 1, 0, 0.08)).toBe(0.4);
  });

  it("gives the same result for equal elapsed time at 60 and 120 Hz", () => {
    let at60 = 0;
    let at120 = 0;
    for (let i = 0; i < 60; i++) at60 = dampAxis(at60, 1, 1 / 60, 0.08);
    for (let i = 0; i < 120; i++) at120 = dampAxis(at120, 1, 1 / 120, 0.08);
    expect(at60).toBeCloseTo(0.999996273346828, 12);
    expect(at120).toBeCloseTo(at60, 12);
  });
});

describe("updateDeadzone", () => {
  it("keeps the existing state between the entry and exit boundaries", () => {
    expect(updateDeadzone(0.1, 0, true)).toBe(true);
    expect(updateDeadzone(0.1, 0, false)).toBe(false);
    expect(updateDeadzone(0.12, 0, true)).toBe(true);
    expect(updateDeadzone(0.121, 0, true)).toBe(false);
    expect(updateDeadzone(0.08, 0, false)).toBe(true);
    expect(updateDeadzone(0.081, 0, false)).toBe(false);
  });

  it("measures the radial distance across both normalized axes", () => {
    expect(updateDeadzone(0.06, 0.06, false)).toBe(false);
    expect(updateDeadzone(-0.05, -0.05, false)).toBe(true);
    expect(updateDeadzone(0.09, -0.09, true)).toBe(false);
    expect(updateDeadzone(0, 0, false)).toBe(true);
  });
});

describe("selectNearestFrame", () => {
  it("uses both yaw and pitch to select the closest existing pose", () => {
    expect(selectNearestFrame(frames, 0, -0.8).id).toBe("up");
    expect(selectNearestFrame(frames, 0.8, 0).id).toBe("right");
    expect(selectNearestFrame(frames, 0.1, 0.1).id).toBe("center");
  });

  it("distinguishes nearer and farther targets on the same ray", () => {
    expect(selectNearestFrame(frames, 0.2, 0).id).toBe("center");
    expect(selectNearestFrame(frames, 0.8, 0).id).toBe("right");
  });

  it("uses squared Euclidean distance rather than Manhattan distance", () => {
    const diagonal = { ...frames[0], id: "diagonal", yaw: 0.6, pitch: 0.6 };
    const axis = { ...frames[2], yaw: 0.9 };
    // Squared distances are 0.72 and 0.81; Manhattan distances reverse this order.
    expect(selectNearestFrame([axis, diagonal], 0, 0)).toBe(diagonal);
  });

  it("returns the actual nearest frame where source coverage has a hole", () => {
    expect(selectNearestFrame(frames, 0.9, 0.9, "center")).toBe(frames[2]);
  });

  it("keeps the previous frame when exactly tied", () => {
    expect(selectNearestFrame(frames, 0.5, -0.5, "right")).toBe(frames[2]);
    expect(selectNearestFrame(frames, 0.5, -0.5, "up")).toBe(frames[1]);
  });

  it("uses manifest order for ties without a tied previous frame", () => {
    expect(selectNearestFrame(frames, 0.5, -0.5)).toBe(frames[0]);
    expect(selectNearestFrame(frames, 0.5, -0.5, "missing")).toBe(frames[0]);
    expect(selectNearestFrame([frames[2], frames[1], frames[0]], 0.5, -0.5)).toBe(frames[2]);
  });

  it("does not keep a previous frame at a slightly greater distance", () => {
    expect(selectNearestFrame(frames, 0.500000001, 0, "center")).toBe(frames[2]);
  });

  it("throws explicitly for an empty frame set", () => {
    expect(() => selectNearestFrame([], 0, 0)).toThrow(/at least one frame/i);
  });
});

describe("reviewed tracking coverage", () => {
  it("retains the complete loop, including formerly sampled-out neighboring frames", () => {
    const sourceFrames = trackingManifest.frames.map(frame => frame.sourceFrame);
    expect(sourceFrames.filter(frame => frame > 0 && frame < 20)).toEqual([]);
    expect(sourceFrames).toContain(20);
    expect(sourceFrames).toContain(191);
    for (const frame of [88, 89, 90, 91, 184, 185, 186, 187]) {
      expect(sourceFrames).toContain(frame);
    }
    for (let frame = 20; frame <= 191; frame++) {
      expect(sourceFrames).toContain(frame);
    }
  });
  it.each([
    [15, 24, 32],
    [165, 90, 98],
    [174, 96, 103],
  ])("uses the gradual source turn at %s degrees", (degrees, first, last) => {
    const angle = degrees * Math.PI / 180;
    const selected = selectNearestFrame(trackingManifest.frames, Math.sin(angle), -Math.cos(angle));
    if (!("sourceFrame" in selected)) throw new Error("Tracking requires video frames");
    expect(selected.sourceFrame).toBeGreaterThanOrEqual(first);
    expect(selected.sourceFrame).toBeLessThanOrEqual(last);
  });

  it.each([[-20, 60], [150, 210]])("does not jump across a pose gap from %s to %s degrees", (start, end) => {
    let previous: PoseFrame | undefined;
    for (let degrees = start; degrees <= end; degrees++) {
      const angle = degrees * Math.PI / 180;
      const selected = selectNearestFrame(trackingManifest.frames, Math.sin(angle), -Math.cos(angle), previous?.id);
      if (previous) {
        expect(Math.hypot(selected.yaw - previous.yaw, selected.pitch - previous.pitch)).toBeLessThan(.18);
      }
      previous = selected;
    }
  });
});


describe("clock pose mapping", () => {
  const directional = trackingManifest.frames.filter(frame => frame.id !== "center");
  const sectors = buildClockSectors(directional);
  it("keeps every retained source pose selectable at its assigned clock angle", () => {
    expect(sectors).toHaveLength(directional.length);
    for (const sector of sectors) {
      expect(selectClockFrame(sectors, sector.angle).id).toBe(sector.frame.id);
    }
  });
  it("gives every retained frame equal angular space without skipping the blink transition", () => {
    const width = Math.PI * 2 / directional.length;
    sectors.forEach((sector, index) => {
      expect(sector.angle).toBeCloseTo(index * width, 12);
      expect(sector.endAngle - sector.startAngle).toBeCloseTo(width, 12);
    });
    expect(sectors[0].frame.id).toBe("up");
    const before = sectors.findIndex(sector => "sourceFrame" in sector.frame && sector.frame.sourceFrame === 133);
    const after = sectors[before + 1];
    expect("sourceFrame" in after.frame && after.frame.sourceFrame).toBe(134);
    expect(after.angle - sectors[before].angle).toBeCloseTo(width, 12);
  });
  it("covers a full turn with adjacent sector boundaries", () => {
    expect(sectors.at(-1)!.endAngle - sectors[0].startAngle).toBeCloseTo(Math.PI * 2);
    sectors.slice(1).forEach((sector, index) => expect(sector.startAngle).toBe(sectors[index].endAngle));
    for (const sector of sectors) {
      expect(selectClockFrame(sectors, (sector.startAngle + sector.endAngle) / 2).id).toBe(sector.frame.id);
    }
  });
});

describe("circular tracking", () => {
  it.each(Array.from({ length: 8 }, (_, i) => [i * Math.PI / 4, i * 16]))("maps compass angle %s to slot %s", (angle, slot) => {
    expect(angleToRingIndex(angle, 128)).toBe(slot);
    expect(angleToRingIndex(angle - Math.PI * 2, 128)).toBe(slot);
  });
  it("takes the short path across UP and reverses without overshoot", () => {
    const from = -0.1, to = 0.1;
    expect(dampAngle(from, to, 1 / 60)).toBeCloseTo(-0.052, 12);
    expect(dampAngle(0.1, -0.1, 1 / 60)).toBeCloseTo(0.052, 12);
    const moving = dampAngle(0, 1, 1 / 60);
    expect(dampAngle(moving, -1, 1 / 60)).toBeLessThan(moving);
    expect(normalizeAngle(-Math.PI)).toBe(Math.PI);
  });
  it("matches 0.24 at 60Hz and equal elapsed time at 120Hz", () => {
    expect(dampAngle(0, 1, 1 / 60)).toBeCloseTo(0.24, 12);
    let a = 0, b = 0;
    for (let i = 0; i < 12; i++) a = dampAngle(a, 1, 1 / 60);
    for (let i = 0; i < 24; i++) b = dampAngle(b, 1, 1 / 120);
    expect(a).toBeCloseTo(b, 12);
  });
  it("enters at viewport radius and exits at 1.15 times that radius", () => {
    expect(circularDeadzone(120, 120, false)).toBe(true);
    expect(circularDeadzone(130, 120, false)).toBe(false);
    expect(circularDeadzone(130, 120, true)).toBe(true);
    expect(circularDeadzone(139, 120, true)).toBe(false);
  });
});
