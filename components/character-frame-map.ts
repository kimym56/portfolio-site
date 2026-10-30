import { buildFrameRegions, type FrameMapGeometry } from "@/lib/character-frame-regions";
import type { ClockSector, PoseFrame } from "@/lib/character-pose";
import styles from "./cursor-tracking-character.module.css";

const ns = "http://www.w3.org/2000/svg";
const source = (frame: PoseFrame) => "sourceFrame" in frame ? String(frame.sourceFrame) : frame.id;

export function createCharacterFrameMap(sectors: readonly ClockSector[], center: PoseFrame,
  select: (x: number, y: number) => PoseFrame) {
  const root = document.createElement("div");
  root.className = styles.frameMap;
  root.dataset.devFeature = "";
  root.dataset.characterDebugFeature = "";
  root.dataset.characterFrameMap = "";
  root.hidden = true;
  root.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS(ns, "svg");
  const regions = document.createElementNS(ns, "g");
  const neutral = document.createElementNS(ns, "circle");
  neutral.classList.add(styles.mapRegion);
  neutral.dataset.frameRegion = center.id;
  neutral.dataset.sourceFrame = source(center);
  const neutralLabel = document.createElementNS(ns, "text");
  neutralLabel.classList.add(styles.mapRegionLabel);
  neutralLabel.textContent = source(center);
  const cursor = document.createElementNS(ns, "circle");
  cursor.classList.add(styles.mapCursor);
  cursor.dataset.characterCursor = "";
  cursor.setAttribute("r", "4");
  const cursorLabel = document.createElementNS(ns, "text");
  cursorLabel.classList.add(styles.mapCursorLabel);
  const legend = document.createElement("span");
  legend.className = styles.mapLegend;
  legend.textContent = "Clock frame regions · equal sectors · orange: displayed frame · dot: cursor target · center: neutral";
  svg.append(regions, neutral, neutralLabel, cursor, cursorLabel);
  root.append(svg, legend);
  document.body.append(root);
  const paths = new Map<string, SVGElement>([[center.id, neutral]]);
  const byId = new Map([...sectors.map(sector => sector.frame), center].map(frame => [frame.id, frame]));
  let geometry: FrameMapGeometry | undefined;
  let active = false;
  let point: { x: number; y: number } | undefined;
  let displayedId = center.id;

  function frameAt(x: number, y: number) {
    return select((x - geometry!.faceX) / geometry!.trackingRadius,
      (y - geometry!.faceY) / geometry!.trackingRadius);
  }
  function pointer(next: typeof point) {
    point = next;
    cursor.style.display = cursorLabel.style.display = active && point ? "" : "none";
    if (!active || !point || !geometry) return;
    const target = frameAt(point.x, point.y);
    cursor.dataset.targetFrame = target.id;
    cursor.dataset.sourceFrame = source(target);
    cursor.setAttribute("cx", String(point.x)); cursor.setAttribute("cy", String(point.y));
    cursorLabel.setAttribute("x", String(Math.max(80, Math.min(geometry.width - 80, point.x))));
    cursorLabel.setAttribute("y", String(point.y < 30 ? point.y + 24 : point.y - 12));
    cursorLabel.textContent = `target ${source(target)} / shown ${source(byId.get(displayedId)!)}`;
  }
  function displayed(id: string) {
    paths.get(displayedId)?.removeAttribute("data-displayed");
    displayedId = id;
    paths.get(id)?.setAttribute("data-displayed", "");
    root.dataset.displayedFrame = id;
    pointer(point);
  }
  function refresh(next: FrameMapGeometry | undefined, visible: boolean, centered: boolean) {
    active = visible && !!next && document.documentElement.dataset.devFeatures !== "hidden" &&
      document.documentElement.dataset.characterDebug === "visible";
    root.hidden = !active;
    if (!active || !next) {
      regions.replaceChildren(); paths.clear(); paths.set(center.id, neutral);
      geometry = undefined;
      pointer(point);
      return;
    }
    const changed = !geometry || Object.keys(next).some(key => next[key as keyof FrameMapGeometry] !== geometry![key as keyof FrameMapGeometry]);
    geometry = next;
    svg.setAttribute("viewBox", `0 0 ${next.width} ${next.height}`);
    // innerWidth includes the scrollbar gutter. Keep SVG units equal to CSS
    // pixels instead of fitting its viewBox into the narrower fixed container.
    svg.setAttribute("width", String(next.width));
    svg.setAttribute("height", String(next.height));
    const radius = next.trackingRadius * (centered ? .12 : .08);
    neutral.setAttribute("cx", String(next.faceX)); neutral.setAttribute("cy", String(next.faceY));
    neutral.setAttribute("r", String(radius));
    neutralLabel.setAttribute("x", String(next.faceX)); neutralLabel.setAttribute("y", String(next.faceY));
    if (changed) {
      regions.replaceChildren(); paths.clear(); paths.set(center.id, neutral);
      for (const region of buildFrameRegions(sectors, next)) {
        const path = document.createElementNS(ns, "path");
        path.classList.add(styles.mapRegion);
        path.dataset.frameRegion = region.frame.id;
        path.dataset.sourceFrame = source(region.frame);
        path.setAttribute("d", region.polygons.map(polygon => `M${polygon.map(v => `${v.x},${v.y}`).join("L")}Z`).join(" "));
        paths.set(region.frame.id, path);
        regions.append(path);
        // Label only where text fits. Thin regions use the exact cursor label.
        for (const polygon of [...region.polygons].sort((a, b) => area(b) - area(a))) {
          const p = polygon.reduce((sum, v) => ({ x: sum.x + v.x / polygon.length, y: sum.y + v.y / polygon.length }), { x: 0, y: 0 });
          if ([[-13, -8], [13, -8], [13, 8], [-13, 8]].some(([dx, dy]) =>
            Math.hypot(p.x + dx - next.faceX, p.y + dy - next.faceY) <= next.trackingRadius * .12 ||
            frameAt(p.x + dx, p.y + dy).id !== region.frame.id)) continue;
          const label = document.createElementNS(ns, "text");
          label.classList.add(styles.mapRegionLabel);
          label.setAttribute("x", String(p.x)); label.setAttribute("y", String(p.y));
          label.textContent = source(region.frame);
          regions.append(label);
          break;
        }
      }
    }
    // Remove the actual neutral circle from the directional regions.
    const circle = `M${next.faceX - radius},${next.faceY}a${radius},${radius} 0 1,0 ${2 * radius},0a${radius},${radius} 0 1,0 ${-2 * radius},0`;
    regions.style.clipPath = `path(evenodd, 'M0,0H${next.width}V${next.height}H0Z ${circle}Z')`;
    displayed(displayedId);
  }
  return { refresh, pointer, displayed, dispose: () => root.remove() };
}

function area(polygon: { x: number; y: number }[]) {
  return Math.abs(polygon.reduce((sum, from, i) => {
    const to = polygon[(i + 1) % polygon.length];
    return sum + from.x * to.y - to.x * from.y;
  }, 0));
}
