"use client";

import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import styles from "./project-detail.module.css";

interface ProjectMediaComparisonProps {
  aspectRatio?: string;
  label: string;
  original: ReactNode;
  originalLabel: string;
  originalDescription: string;
  children: ReactNode;
}

export function ProjectMediaComparison({
  aspectRatio,
  label,
  original,
  originalLabel,
  originalDescription,
  children,
}: ProjectMediaComparisonProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const originalRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef(50);

  // Direct writes keep the mask and divider together without rendering the videos on every move.
  function setPosition(value: number) {
    const position = Math.min(100, Math.max(0, value));
    positionRef.current = position;
    originalRef.current!.style.clipPath = `inset(0 ${100 - position}% 0 0)`;
    const slider = sliderRef.current!;
    slider.style.left = `${position}%`;
    slider.setAttribute("aria-valuenow", String(Math.round(position)));
    slider.setAttribute("aria-valuetext", `${Math.round(position)}% original, ${100 - Math.round(position)}% My Mimesis`);
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = frameRef.current!.getBoundingClientRect();
    if (width > 0) setPosition(((event.clientX - left) / width) * 100);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    delete event.currentTarget.dataset.pointerFocus;
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = positionRef.current - 4;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = positionRef.current + 4;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = 100;
        break;
      default:
        return;
    }
    event.preventDefault();
    setPosition(next);
  }

  return (
    <div ref={frameRef} className={styles.mediaComparisonFrame} style={aspectRatio ? { aspectRatio } : undefined}>
      <div
        ref={originalRef}
        className={styles.mediaComparisonPane}
        data-media-role="original"
        aria-label={originalDescription}
        style={{ clipPath: "inset(0 50% 0 0)" }}
      >
        <div className={styles.mediaComparisonVisual}>{original}</div>
        <span className={styles.mediaComparisonLabel}>{originalLabel}</span>
      </div>
      <div className={styles.mediaComparisonPane} data-media-role="mimesis" aria-label="My Mimesis">
        <div className={styles.mediaComparisonVisual}>{children}</div>
        <span className={styles.mediaComparisonLabel}>My Mimesis</span>
      </div>
      <div
        ref={sliderRef}
        className={styles.mediaComparisonSlider}
        role="slider"
        tabIndex={0}
        aria-label={`Compare ${label}: original and My Mimesis`}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={50}
        aria-valuetext="50% original, 50% My Mimesis"
        style={{ left: "50%" }}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          delete event.currentTarget.dataset.pointerFocus;
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          // Browsers can retain :focus-visible when a keyboard-focused slider is clicked.
          event.currentTarget.dataset.pointerFocus = "true";
          event.currentTarget.setPointerCapture(event.pointerId);
          movePointer(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) movePointer(event);
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
      />
    </div>
  );
}
