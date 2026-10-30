import type { ClockSector, PoseFrame } from "./character-pose";

export type FrameMapGeometry = { faceX: number; faceY: number; trackingRadius: number; width: number; height: number };
type Point = { x: number; y: number };
export type FrameRegion = { frame: PoseFrame; polygons: Point[][] };

function clip(polygon: Point[], a: number, b: number, c: number): Point[] {
  const result: Point[] = [];
  for (let index = 0; index < polygon.length; index++) {
    const from = polygon[index], to = polygon[(index + 1) % polygon.length];
    const d1 = a * from.x + b * from.y - c, d2 = a * to.x + b * to.y - c;
    if (d1 <= 0) result.push(from);
    if ((d1 <= 0) !== (d2 <= 0)) {
      const t = d1 / (d1 - d2);
      result.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    }
  }
  return result;
}

// Each clock sector is bounded by two rays from the face, clipped to the viewport.
export function buildFrameRegions(sectors: readonly ClockSector[], g: FrameMapGeometry): FrameRegion[] {
  const regions = sectors.map(sector => ({ frame: sector.frame, polygons: [] as Point[][] }));
  sectors.forEach((sector, index) => {
    const span = sector.endAngle - sector.startAngle;
    const pieces = Math.ceil(span / Math.PI);
    for (let part = 0; part < pieces; part++) {
      const start = sector.startAngle + span * part / pieces;
      const end = sector.startAngle + span * (part + 1) / pieces;
      const sx = Math.sin(start), sy = -Math.cos(start), ex = Math.sin(end), ey = -Math.cos(end);
      let polygon = [{ x: 0, y: 0 }, { x: g.width, y: 0 }, { x: g.width, y: g.height }, { x: 0, y: g.height }];
      polygon = clip(polygon, sy, -sx, sy * g.faceX - sx * g.faceY);
      polygon = clip(polygon, -ey, ex, -ey * g.faceX + ex * g.faceY);
      if (polygon.length >= 3) regions[index].polygons.push(polygon);
    }
  });
  return regions.filter(region => region.polygons.length > 0);
}
