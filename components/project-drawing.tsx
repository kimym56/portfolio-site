"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./project-drawing.module.css";

// Keep a finished illustration finished across project-panel remounts and themes.
const playedDrawings = new Set<string>();

interface ProjectDrawingProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  shouldReduceMotion: boolean;
}

export function ProjectDrawing({ src, alt, width, height, shouldReduceMotion }: ProjectDrawingProps) {
  const frameRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLSpanElement>(null);
  const playedRef = useRef(false);

  useEffect(() => {
    const frame = frameRef.current;
    const overlay = overlayRef.current;
    if (!frame || !overlay) return;
    const drawingKey = src.replace(/-dark(?=\.svg$)/, "");
    if (playedDrawings.has(drawingKey)) playedRef.current = true;
    frame.dataset.drawingState = playedRef.current ? "complete" : "static";
    if (playedRef.current || shouldReduceMotion || !src.startsWith("/images/projects/") || !src.endsWith(".svg")) return;
    if (typeof IntersectionObserver !== "function" || typeof SVGElement.prototype.animate !== "function") return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;

    let disposed = false;
    let stopped = false;
    let visible = false;
    let prepared = false;
    let observer: IntersectionObserver | undefined;
    const animations: Animation[] = [];
    const request = new AbortController();

    function settle() {
      if (stopped) return;
      stopped = true;
      frame!.dataset.drawingState = playedRef.current ? "complete" : "static";
      overlay!.shadowRoot?.replaceChildren();
      for (const animation of animations) animation.cancel();
      observer?.disconnect();
      request.abort();
    }

    function start() {
      if (disposed || stopped || !prepared || !visible || playedRef.current) return;
      if (playedDrawings.has(drawingKey)) {
        playedRef.current = true;
        settle();
        return;
      }
      playedRef.current = true;
      playedDrawings.add(drawingKey);
      frame!.dataset.drawingState = "drawing";
      observer?.disconnect();
      for (const animation of animations) animation.play();
      void Promise.all(animations.map(animation => animation.finished)).then(
        () => { if (!disposed) settle(); },
        () => { if (!disposed) settle(); },
      );
    }

    function reduceMotion(event: MediaQueryListEvent) {
      if (!event.matches) return;
      playedRef.current = true;
      settle();
    }

    try {
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
        start();
      }, { threshold: 0.15 });
      observer.observe(frame);
      preference.addEventListener("change", reduceMotion);

      void fetch(src, { signal: request.signal })
        .then(response => {
          if (!response.ok) throw new Error("Drawing unavailable");
          return response.text();
        })
        .then(source => {
          if (disposed || stopped) return;
          const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
          if (parsed.documentElement.localName !== "svg" || parsed.querySelector("parsererror")) throw new Error("Invalid drawing");
          const svg = document.importNode(parsed.documentElement, true) as unknown as SVGSVGElement;
          // Repository-owned SVG styles and IDs must stay isolated from the page.
          const root = overlay.shadowRoot ?? overlay.attachShadow({ mode: "open" });
          root.replaceChildren(svg);
          svg.style.width = "100%";
          svg.style.height = "100%";
          svg.style.display = "block";

          const geometry = [...svg.querySelectorAll<SVGGeometryElement>("path, rect, circle, line, polyline, polygon, ellipse")]
            .filter(element => !element.closest("defs"))
            .map(element => ({
              element,
              stroke: getComputedStyle(element).stroke,
              dash: getComputedStyle(element).strokeDasharray,
              fill: getComputedStyle(element).fill,
              fillOpacity: getComputedStyle(element).fillOpacity,
              opacity: getComputedStyle(element).opacity,
              length: element.getTotalLength(),
              outline: element.matches(".surface, .inset, .obj, .border, .well, .hug, .frame"),
            }));

          function animate(element: SVGElement, frames: Keyframe[], duration: number, delay: number) {
            const animation = element.animate(frames, {
              duration, delay, easing: "cubic-bezier(0.645, 0.045, 0.355, 1)", fill: "both",
            });
            animation.pause();
            animation.currentTime = 0;
            animations.push(animation);
          }

          for (const [index, { element, stroke, dash, fill, fillOpacity, opacity, length, outline }] of geometry.entries()) {
            // Follow the artwork's order, letting longer contours take more pen time.
            const progress = index / Math.max(1, geometry.length - 1);
            const delay = outline ? progress * 500 : 400 + progress * 1000;
            if (stroke !== "none" && length > 0 && dash === "none") {
              const strokeDasharray = `${length} ${length + 2}`;
              animate(element, [
                { strokeDasharray, strokeDashoffset: length + 2 },
                { strokeDasharray, strokeDashoffset: 0 },
              ], outline ? Math.min(1800, 1100 + length * 0.3) : Math.min(1400, 650 + length * 0.7), delay);
              if (fill !== "none") animate(element, [{ fillOpacity: 0 }, { fillOpacity }], 650, delay + 150);
            } else {
              // Preserve dashed connectors and filled marks instead of redrawing their style.
              animate(element, [{ opacity: 0 }, { opacity }], 450, delay + 250);
            }
          }
          for (const label of svg.querySelectorAll<SVGTextElement>("text")) {
            if (!label.closest("defs")) animate(label, [{ opacity: 0 }, { opacity: getComputedStyle(label).opacity }], 450, 1400);
          }
          if (animations.length === 0) { settle(); return; }
          prepared = true;
          frame.dataset.drawingState = "ready";
          start();
        })
        .catch(() => { if (!disposed) settle(); });
    } catch {
      settle();
    }

    return () => {
      disposed = true;
      preference.removeEventListener("change", reduceMotion);
      settle();
    };
  }, [src, shouldReduceMotion]);

  return (
    <span ref={frameRef} className={styles.frame} data-testid="project-drawing" data-drawing-state="static">
      <Image className={styles.image} src={src} alt={alt} width={width} height={height} sizes="(max-width: 999px) 100vw, 50vw" unoptimized />
      <span ref={overlayRef} className={styles.overlay} data-drawing-overlay aria-hidden="true" />
    </span>
  );
}
