"use client";

import { useEffect, useRef } from "react";
import { buildClockSectors, dampAngle, normalizeAngle, selectClockFrame, updateDeadzone } from "@/lib/character-pose";
import manifest from "@/public/frames/character-tracking/manifest.json";
import packed from "@/public/frames/character-tracking-packed/manifest.json";
import styles from "./cursor-tracking-character.module.css";
import { createCharacterFrameMap } from "./character-frame-map";

const center = manifest.frames.find(frame => frame.id === manifest.canonical.center)!;
const directionalFrames = manifest.frames.filter(frame => frame.id !== center.id);
const clockSectors = buildClockSectors(directionalFrames);
const frameLabels = new Map(manifest.frames.map(frame => [frame.id, `${frame.id}.webp · frame ${frame.sourceFrame}`]));
const packedFrames = new Map(packed.frames.map(frame => [frame.id, frame]));

export default function CursorTrackingCharacter({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLImageElement>(null);
  const frameLabelRef = useRef<HTMLSpanElement>(null);
  const targetLabelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    const frameLabel = frameLabelRef.current;
    const targetLabel = targetLabelRef.current;
    // Older/unsupported environments retain the server-rendered image.
    if (!root || !canvas || !fallback || !frameLabel || typeof matchMedia !== "function" ||
        typeof requestAnimationFrame !== "function" || typeof ResizeObserver !== "function" ||
        typeof IntersectionObserver !== "function" || typeof Image === "undefined" ||
        typeof Image.prototype.decode !== "function") return;
    if (packed.width !== manifest.width || packed.height !== manifest.height ||
        packedFrames.size !== directionalFrames.length ||
        directionalFrames.some(frame => !packedFrames.has(frame.id))) return;
    const sourceCanvas = document.createElement("canvas");
    sourceCanvas.width = manifest.width;
    sourceCanvas.height = manifest.height;
    let context: CanvasRenderingContext2D | null;
    let sourceContext: CanvasRenderingContext2D | null;
    try { context = canvas.getContext("2d"); sourceContext = sourceCanvas.getContext("2d"); } catch { return; }
    if (!context || !sourceContext) return;
    const ctx = context;
    const sourceCtx = sourceContext;
    const section = root.closest("section");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(any-pointer: fine)");
    const hover = matchMedia("(any-hover: hover)");
    const mobile = matchMedia("(max-width: 48rem) and (pointer: coarse)");
    const cache = new Map<string, HTMLImageElement>();
    let disposed = false;
    let failed = false;
    let canvasFailed = false;
    let loading = false;
    let ready = false;
    let onScreen = true;
    let poseRaf = 0;
    let geometryRaf = 0;
    let previousTime: number | undefined;
    let selectedId = center.id;
    let drawnId: string | undefined;
    let composedId: string | undefined;
    let centered = true;
    let currentAngle = 0;
    let targetAngle = 0;
    let pointer: { x: number; y: number } | undefined;
    let tapStart: { x: number; y: number; id: number } | undefined;
    let touchRequested = false;
    let touchActive = false;
    let touchReturnTimer: ReturnType<typeof setTimeout> | undefined;
    let geometry: {
      faceX: number; faceY: number; trackingRadius: number;
      width: number; height: number; x: number; y: number; drawWidth: number; drawHeight: number;
    } | undefined;
    let dprMedia: MediaQueryList | undefined;
    const desktopInput = () => fine.matches && hover.matches;
    const enabled = () => !!section && !reduced.matches &&
      (desktopInput() || (mobile.matches && touchRequested));
    const visible = () => onScreen && !document.hidden;
    const responding = () => !disposed && ready && enabled() && visible();
    function selectPose(yaw: number, pitch: number, previousId?: string) {
      return updateDeadzone(yaw, pitch, centered) ? center :
        selectClockFrame(clockSectors, Math.atan2(yaw, -pitch), previousId);
    }
    const frameMap = createCharacterFrameMap(clockSectors, center, (yaw, pitch) => selectPose(yaw, pitch, selectedId));
    function refreshMap() {
      frameMap.refresh(geometry ? { faceX: geometry.faceX, faceY: geometry.faceY,
        trackingRadius: geometry.trackingRadius, width: window.innerWidth, height: window.innerHeight } : undefined,
      enabled() && visible(), centered);
    }
    function reportTarget() {
      if (!targetLabel) return;
      const frame = centered ? center : selectClockFrame(clockSectors, targetAngle, selectedId);
      targetLabel.textContent = `Target: ${frameLabels.get(frame.id)}`;
    }

    function stopPose() {
      if (poseRaf) cancelAnimationFrame(poseRaf);
      poseRaf = 0;
      previousTime = undefined;
    }
    function draw(id: string, force = false) {
      const base = cache.get(center.id);
      const entry = packedFrames.get(id);
      const atlas = entry && cache.get(entry.atlasId);
      if (canvasFailed || !geometry || !base || (id !== center.id && !atlas) || disposed ||
          !visible() || (!force && drawnId === id)) return;
      try {
        if (composedId !== id) {
          sourceCtx.clearRect(0, 0, manifest.width, manifest.height);
          sourceCtx.drawImage(base, 0, 0);
          if (entry && atlas) {
            const { x, y, width, height } = packed.patch;
            // Replace RGBA pixels: drawing over the base would retain its old face
            // wherever the selected pose has transparent hair/background pixels.
            sourceCtx.clearRect(x, y, width, height);
            sourceCtx.drawImage(atlas, entry.sx, entry.sy, width, height, x, y, width, height);
          }
          composedId = id;
        }
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, geometry.width, geometry.height);
        ctx.drawImage(sourceCanvas, geometry.x, geometry.y, geometry.drawWidth, geometry.drawHeight);
        drawnId = id;
        selectedId = id;
        // Both changes occur in this task, before the browser can paint.
        fallback!.hidden = true;
        canvas!.hidden = false;
        frameLabel!.textContent = frameLabels.get(id)!;
        frameMap.displayed(id);
      } catch {
        canvasFailed = true; failed = true; ready = false; stopPose();
        if (geometryRaf) cancelAnimationFrame(geometryRaf);
        geometryRaf = 0;
        canvas!.hidden = true; fallback!.hidden = false;
        frameLabel!.textContent = frameLabels.get(center.id)!;
        frameMap.displayed(center.id);
      }
    }
    function pinCenter() {
      stopPose(); centered = true;
      currentAngle = targetAngle = 0;
      selectedId = center.id;
      draw(center.id);
      reportTarget();
    }
    function settled() {
      return Math.abs(normalizeAngle(targetAngle - currentAngle)) <= 0.001;
    }
    function drawPose() {
      draw(centered ? center.id : selectClockFrame(clockSectors, currentAngle, selectedId).id);
    }
    function tick(time: number) {
      poseRaf = 0;
      if (!responding()) { previousTime = undefined; return; }
      const dt = previousTime === undefined ? 0 : Math.max(0, (time - previousTime) / 1000);
      previousTime = time;
      currentAngle = dampAngle(currentAngle, targetAngle, dt);
      const done = settled();
      if (done) currentAngle = targetAngle;
      drawPose();
      if (!done && responding()) poseRaf = requestAnimationFrame(tick);
      else previousTime = undefined;
    }
    function wake() {
      if (!responding() || poseRaf) return;
      if (settled()) {
        currentAngle = targetAngle;
        drawPose();
        return;
      }
      previousTime = undefined;
      poseRaf = requestAnimationFrame(tick);
    }
    function retarget() {
      if (!responding() || !geometry) return;
      const wasCentered = centered;
      if (!pointer) {
        centered = true;
      } else {
        const dx = pointer.x - geometry.faceX, dy = pointer.y - geometry.faceY;
        centered = updateDeadzone(dx / geometry.trackingRadius, dy / geometry.trackingRadius, centered);
        if (!centered) targetAngle = Math.atan2(dx, -dy);
      }
      if (centered) { stopPose(); targetAngle = currentAngle; draw(center.id); }
      else if (wasCentered) currentAngle = targetAngle;
      reportTarget();
      frameMap.pointer(pointer);
      if (wasCentered !== centered) refreshMap();
      wake();
    }
    function watchDpr() {
      dprMedia?.removeEventListener?.("change", dprChanged);
      dprMedia = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprMedia.addEventListener?.("change", dprChanged);
    }
    function dprChanged() { watchDpr(); invalidateGeometry(); }
    function readGeometry() {
      geometryRaf = 0;
      if (canvasFailed || disposed || !visible()) return;
      // The root has identical CSS dimensions even while the canvas is hidden.
      const rect = root!.getBoundingClientRect();
      if (![rect.width, rect.height, window.innerWidth, window.innerHeight].every(value => Number.isFinite(value) && value > 0)) {
        geometry = undefined; stopPose(); refreshMap(); return;
      }
      const scale = Math.min(rect.width / manifest.width, rect.height / manifest.height);
      const drawWidth = manifest.width * scale;
      const drawHeight = manifest.height * scale;
      const x = (rect.width - drawWidth) / 2;
      const y = (rect.height - drawHeight) / 2;
      const cssSizeChanged = geometry?.width !== rect.width || geometry?.height !== rect.height;
      geometry = {
        faceX: rect.left + x + manifest.faceCenter.x * drawWidth,
        faceY: rect.top + y + manifest.faceCenter.y * drawHeight,
        trackingRadius: Math.max(drawWidth * 0.75, Math.min(window.innerWidth, window.innerHeight) * 0.3),
        width: rect.width, height: rect.height, x, y, drawWidth, drawHeight,
      };
      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(rect.width * dpr), height = Math.round(rect.height * dpr);
      const resized = canvas!.width !== width || canvas!.height !== height;
      if (resized) {
        canvas!.width = width; canvas!.height = height;
      }
      // Zoom can change DPR and CSS size while retaining the same backing size.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(selectedId, resized || cssSizeChanged);
      retarget();
      refreshMap();
    }
    function invalidateGeometry() {
      if (!canvasFailed && !disposed && visible() && !geometryRaf) geometryRaf = requestAnimationFrame(readGeometry);
    }
    async function decode(id: string, src: string, width: number, height: number) {
      const image = new Image();
      image.src = src;
      await image.decode();
      if (image.naturalWidth !== width || image.naturalHeight !== height) throw new Error("Character asset dimensions differ");
      if (!disposed) cache.set(id, image);
    }
    async function preload() {
      if (loading || ready || failed || !enabled() || !cache.has(center.id) || disposed) return;
      loading = true;
      const remaining = packed.atlases;
      let index = 0;
      try {
        await Promise.all(Array.from({ length: 4 }, async () => {
          while (!disposed && !failed && enabled() && index < remaining.length) {
            const frame = remaining[index++];
            if (!cache.has(frame.id)) await decode(frame.id, frame.src, frame.width, frame.height);
          }
        }));
        if (!disposed && !failed && cache.size === packed.atlases.length + 1) ready = true;
      } catch {
        if (!disposed) { failed = true; ready = false; pinCenter(); }
      } finally {
        loading = false;
        if (!disposed && ready) {
          retarget();
          if (touchActive) scheduleTouchReturn();
        }
        // An enable change during a paused worker may need to restart the queue.
        else if (!disposed && !failed && enabled()) void preload();
      }
    }
    function preferenceChanged() {
      if (canvasFailed) return;
      if (touchActive && !mobile.matches) neutral();
      if (!enabled()) { neutral(); pinCenter(); }
      else { void preload(); retarget(); }
      refreshMap();
    }
    function pointerMoved(event: PointerEvent) {
      if (event.pointerType === "touch" && tapStart &&
          Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) > 10) tapStart = undefined;
      if (event.pointerType !== "mouse" && !(event.pointerType === "pen" && event.buttons === 0)) return;
      if (!desktopInput() || !enabled()) return;
      clearTimeout(touchReturnTimer); touchActive = false;
      pointer = { x: event.clientX, y: event.clientY };
      retarget();
    }
    function touchStarted(event: PointerEvent) {
      tapStart = undefined;
      if (event.pointerType !== "touch" || event.isPrimary === false || !mobile.matches ||
          reduced.matches || !visible() || !(event.target instanceof Element) ||
          !section?.contains(event.target) ||
          event.target.closest("a, button, input, select, textarea, summary, [role='button'], [contenteditable]")) return;
      tapStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }
    function touchEnded(event: PointerEvent) {
      const start = tapStart;
      tapStart = undefined;
      if (!start || event.pointerType !== "touch" || event.pointerId !== start.id ||
          !mobile.matches || reduced.matches || !visible() ||
          Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
      touchRequested = touchActive = true;
      pointer = { x: event.clientX, y: event.clientY };
      clearTimeout(touchReturnTimer);
      void preload();
      retarget();
      if (ready) scheduleTouchReturn();
    }
    function touchCanceled() { tapStart = undefined; }
    function scheduleTouchReturn() {
      clearTimeout(touchReturnTimer);
      touchReturnTimer = setTimeout(neutral, 1200);
    }
    function neutral() {
      clearTimeout(touchReturnTimer); touchActive = false; tapStart = undefined;
      pointer = undefined; retarget();
    }
    function visibilityChanged() {
      if (!visible()) {
        if (touchActive) neutral();
        stopPose();
        if (geometryRaf) cancelAnimationFrame(geometryRaf);
        geometryRaf = 0;
      } else invalidateGeometry();
      refreshMap();
    }
    const resizeObserver = new ResizeObserver(invalidateGeometry);
    resizeObserver.observe(root);
    if (section) resizeObserver.observe(section);
    const intersectionObserver = new IntersectionObserver(entries => {
      onScreen = entries.some(entry => entry.isIntersecting);
      visibilityChanged();
    });
    intersectionObserver.observe(root);
    const devObserver = new MutationObserver(refreshMap);
    devObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-dev-features", "data-character-debug"] });
    [reduced, fine, hover, mobile].forEach(media => media.addEventListener?.("change", preferenceChanged));
    window.addEventListener("pointermove", pointerMoved, { passive: true });
    window.addEventListener("pointerdown", touchStarted, { passive: true });
    window.addEventListener("pointerup", touchEnded, { passive: true });
    window.addEventListener("pointercancel", touchCanceled);
    window.addEventListener("pointerleave", neutral);
    window.addEventListener("blur", neutral);
    window.addEventListener("resize", invalidateGeometry, { passive: true });
    window.addEventListener("scroll", invalidateGeometry, { passive: true, capture: true });
    document.addEventListener("visibilitychange", visibilityChanged);
    document.fonts?.addEventListener?.("loadingdone", invalidateGeometry);
    void document.fonts?.ready.then(() => { if (!disposed) invalidateGeometry(); });
    watchDpr();
    invalidateGeometry();
    void decode(center.id, packed.base.src, manifest.width, manifest.height).then(() => {
      if (disposed) return;
      draw(center.id);
      void preload();
    }).catch(() => { if (!disposed) failed = true; });

    return () => {
      disposed = true;
      clearTimeout(touchReturnTimer);
      stopPose();
      if (geometryRaf) cancelAnimationFrame(geometryRaf);
      resizeObserver.disconnect(); intersectionObserver.disconnect();
      devObserver.disconnect(); frameMap.dispose();
      [reduced, fine, hover, mobile].forEach(media => media.removeEventListener?.("change", preferenceChanged));
      dprMedia?.removeEventListener?.("change", dprChanged);
      window.removeEventListener("pointermove", pointerMoved);
      window.removeEventListener("pointerdown", touchStarted);
      window.removeEventListener("pointerup", touchEnded);
      window.removeEventListener("pointercancel", touchCanceled);
      window.removeEventListener("pointerleave", neutral);
      window.removeEventListener("blur", neutral);
      window.removeEventListener("resize", invalidateGeometry);
      window.removeEventListener("scroll", invalidateGeometry, true);
      document.removeEventListener("visibilitychange", visibilityChanged);
      document.fonts?.removeEventListener?.("loadingdone", invalidateGeometry);
      cache.clear(); pointer = undefined; geometry = undefined;
      sourceCanvas.width = sourceCanvas.height = 0;
    };
  }, []);

  return (
    <div ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- immediate decorative SSR fallback */}
      <img ref={fallbackRef} src={packed.base.src} width={manifest.width} height={manifest.height} alt="" fetchPriority="high" />
      <canvas ref={canvasRef} width={manifest.width} height={manifest.height} hidden aria-hidden="true" />
      <span className={styles.frameLabel} data-dev-feature="" data-character-debug-feature="">
        <span ref={frameLabelRef} data-character-displayed-frame="">{frameLabels.get(center.id)}</span>
        <span ref={targetLabelRef} data-character-target-frame="">Target: {frameLabels.get(center.id)}</span>
      </span>
    </div>
  );
}
