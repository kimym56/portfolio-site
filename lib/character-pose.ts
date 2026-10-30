export type PoseName =
  | "center"
  | "up"
  | "upper-right"
  | "right"
  | "lower-right"
  | "down"
  | "lower-left"
  | "left"
  | "upper-left";

export type PoseFrame = {
  id: string;
  src: string;
  yaw: number;
  pitch: number;
} & (
  | { sourceFrame: number }
  | { sourceRow: number; sourceColumn: number; sourceBox: number[] }
);

export interface CharacterManifest {
  schemaVersion: number;
  width: number;
  height: number;
  source: {
    sha256: string;
    width: number;
    height: number;
  } & (
    | { kind?: "video"; fps: number; frameCount: number }
    | { kind: "atlas"; rows: number; columns: number }
  );
  faceCenter: { x: number; y: number };
  sampledBackgroundRgb: [number, number, number];
  canonical: Record<PoseName, string>;
  frames: PoseFrame[];
}

export function clampAxis(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

// Radii come from cached geometry and must be positive and finite.
export function mapPointer(
  dx: number,
  dy: number,
  radiusX: number,
  radiusY: number,
): { yaw: number; pitch: number } {
  return { yaw: clampAxis(dx / radiusX), pitch: clampAxis(dy / radiusY) };
}

export function dampAxis(
  current: number,
  target: number,
  deltaSeconds: number,
  timeConstantSeconds: number,
): number {
  return current + (target - current) * (1 - Math.exp(-deltaSeconds / timeConstantSeconds));
}

export function updateDeadzone(
  normalizedX: number,
  normalizedY: number,
  wasCentered: boolean,
): boolean {
  return Math.hypot(normalizedX, normalizedY) <= (wasCentered ? 0.12 : 0.08);
}

export function selectNearestFrame(
  frames: readonly PoseFrame[],
  yaw: number,
  pitch: number,
  previousId?: string,
): PoseFrame {
  if (frames.length === 0) throw new Error("Pose selection requires at least one frame");

  let nearest = frames[0];
  let nearestDistance = Infinity;
  for (const frame of frames) {
    const distance = (frame.yaw - yaw) ** 2 + (frame.pitch - pitch) ** 2;
    if (distance < nearestDistance || (distance === nearestDistance && frame.id === previousId)) {
      nearest = frame;
      nearestDistance = distance;
    }
  }
  return nearest;
}

// Clockwise angles from UP; the positive PI tie matches the reference.
export function normalizeAngle(angle: number): number {
  const wrapped = angle % (2 * Math.PI);
  return wrapped <= -Math.PI ? wrapped + 2 * Math.PI : wrapped > Math.PI ? wrapped - 2 * Math.PI : wrapped;
}

export type ClockSector = { frame: PoseFrame; angle: number; startAngle: number; endAngle: number };

export function buildClockSectors(frames: readonly PoseFrame[]): ClockSector[] {
  const turn = Math.PI * 2;
  const ordered = frames.map(frame => ({ frame, angle: (Math.atan2(frame.yaw, -frame.pitch) + turn) % turn }))
    .sort((a, b) => a.angle - b.angle);
  // Preserve clockwise pose order and the UP seam, then give every retained
  // frame the same share of a turn, including neighbors of excluded blinks.
  const width = turn / ordered.length;
  return ordered.map((item, index) => ({ ...item,
    angle: index * width,
    startAngle: (index - .5) * width,
    endAngle: (index + .5) * width,
  }));
}

export function selectClockFrame(sectors: readonly ClockSector[], angle: number, previousId?: string): PoseFrame {
  if (!sectors.length) throw new Error("Clock selection requires at least one directional frame");
  let nearest = sectors[0], distance = Infinity;
  for (const sector of sectors) {
    const difference = Math.abs(normalizeAngle(sector.angle - angle));
    if (difference < distance || (difference === distance && sector.frame.id === previousId)) {
      nearest = sector; distance = difference;
    }
  }
  return nearest.frame;
}

export const ANGULAR_TIME_CONSTANT = -1 / (60 * Math.log(1 - 0.24));
export function dampAngle(current: number, target: number, deltaSeconds: number): number {
  return normalizeAngle(current + normalizeAngle(target - current) * (1 - Math.exp(-deltaSeconds / ANGULAR_TIME_CONSTANT)));
}
export function angleToRingIndex(angle: number, count: number): number {
  const normalized = normalizeAngle(angle);
  const clockwise = normalized < 0 ? normalized + 2 * Math.PI : normalized;
  return Math.round(clockwise / (2 * Math.PI) * count) % count || 0;
}
export function circularDeadzone(distance: number, radius: number, wasCentered: boolean): boolean {
  return distance <= radius * (wasCentered ? 1.15 : 1);
}
