"use client";

import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import styles from "./hero-split.module.css";

const FIRST_HOLD_MS = 2000;
const HOLD_MS = 5000;
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(listener: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}
const getReducedMotion = () => typeof window.matchMedia !== "function" || window.matchMedia(reducedMotionQuery).matches;
const getVisible = () => document.visibilityState === "visible";

interface Playback {
  activeIndex: number;
  hasBegunHandoff: boolean;
  previousIndex: number | null;
  currentReady: boolean;
  nextReady: boolean;
  holdElapsed: boolean;
  imageDone: boolean;
  textDone: boolean;
  failed: boolean;
}
type Action =
  | { type: "ready"; index: number; forIndex: number }
  | { type: "hold" }
  | { type: "begin"; index: number; imageChanges: boolean; textChanges: boolean }
  | { type: "complete"; index: number; part: "imageDone" | "textDone" }
  | { type: "suspend" | "fail" };

function settle(state: Playback): Playback {
  return {
    ...state,
    previousIndex: null,
    nextReady: state.previousIndex === null ? state.nextReady : false,
    holdElapsed: false,
  };
}
function playbackReducer(state: Playback, action: Action): Playback {
  switch (action.type) {
    case "ready":
      if (action.forIndex !== state.activeIndex || state.previousIndex !== null) return state;
      return { ...state, [action.index === state.activeIndex ? "currentReady" : "nextReady"]: true };
    case "hold":
      return { ...state, holdElapsed: true };
    case "begin":
      return {
        ...state, activeIndex: action.index, previousIndex: state.activeIndex, hasBegunHandoff: true,
        currentReady: true, nextReady: false, holdElapsed: false,
        imageDone: !action.imageChanges, textDone: !action.textChanges,
      };
    case "complete": {
      if (action.index !== state.activeIndex || state.previousIndex === null) return state;
      const completed = { ...state, [action.part]: true };
      return completed.imageDone && completed.textDone ? settle(completed) : completed;
    }
    case "suspend":
      return state.previousIndex === null && !state.holdElapsed ? state : settle(state);
    case "fail":
      return { ...settle(state), failed: true };
  }
}

export function RotationTimer({ deadline, durationMs, status }: {
  deadline: RefObject<number | null>;
  durationMs: number;
  status: string | null;
}) {
  const [remainingMs, setRemainingMs] = useState(durationMs);
  useEffect(() => {
    if (status) return;
    const timer = window.setInterval(() => {
      if (deadline.current !== null) {
        setRemainingMs(Math.max(0, deadline.current - performance.now()));
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [deadline, status]);

  return (
    <span className={styles.motionTimer} data-testid="hero-motion-timer" data-dev-feature="" aria-live="off">
      {status ?? `Next change in ${(remainingMs / 1000).toFixed(1)} s`}
    </span>
  );
}

export function useRotationPlayback(count: number, images: string[], waitForText: boolean) {
  const holdDeadline = useRef<number | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, () => true);
  const visible = useSyncExternalStore(subscribeVisibility, getVisible, () => false);
  const [state, dispatch] = useReducer(playbackReducer, {
    activeIndex: 0, previousIndex: null, hasBegunHandoff: false, currentReady: images.length === 0,
    nextReady: false, holdElapsed: false, imageDone: false, textDone: false,
    failed: false,
  });
  const { activeIndex, previousIndex } = state;
  const nextIndex = count > 0 ? (activeIndex + 1) % count : 0;
  const imageSource = (index: number) => images[index % images.length];
  const currentSource = imageSource(activeIndex);
  const nextSource = imageSource(nextIndex);
  const transitioning = previousIndex !== null;
  const playbackAllowed = !reducedMotion && visible && !state.failed && count > 1;
  const nextReady = !nextSource || nextSource === currentSource || state.nextReady;
  const holdMs = state.hasBegunHandoff ? HOLD_MS : FIRST_HOLD_MS;
  const timerStatus = state.failed ? "Image unavailable"
    : reducedMotion ? "Reduced motion"
    : count < 2 ? "Static"
    : !visible ? "Tab hidden"
    : !state.currentReady ? "Loading portrait"
    : transitioning ? (waitForText ? "Changing role" : "Changing portrait")
    : state.holdElapsed && !nextReady ? "Waiting for next image"
    : null;

  useEffect(() => {
    if (!playbackAllowed) {
      dispatch({ type: "suspend" });
      return;
    }
    if (!state.currentReady || transitioning) return;
    // The development display observes this deadline; it never drives playback.
    holdDeadline.current = performance.now() + holdMs;
    const timer = window.setTimeout(() => dispatch({ type: "hold" }), holdMs);
    return () => {
      window.clearTimeout(timer);
      holdDeadline.current = null;
    };
  }, [playbackAllowed, state.currentReady, holdMs, transitioning, activeIndex]);

  useEffect(() => {
    if (playbackAllowed && state.currentReady && state.holdElapsed && nextReady && !transitioning) {
      dispatch({ type: "begin", index: nextIndex, imageChanges: currentSource !== nextSource, textChanges: waitForText });
    }
  }, [playbackAllowed, state.currentReady, state.holdElapsed, nextReady, transitioning, nextIndex, currentSource, nextSource, waitForText]);

  // Keep decoded nodes mounted across handoffs and preference changes.
  // Readiness belongs to the mounted image, not just its URL.
  const imageIndices = transitioning
    ? [previousIndex, activeIndex]
    : [activeIndex, ...((!reducedMotion || state.nextReady) && !state.failed && count > 1 ? [nextIndex] : [])];
  const uniqueIndices = imageIndices.filter((index, position) =>
    imageSource(index) && imageIndices.findIndex(other => imageSource(other) === imageSource(index)) === position,
  );

  return { activeIndex, previousIndex, nextIndex, currentSource, transitioning, playbackAllowed,
    holdMs, timerStatus, holdDeadline, uniqueIndices, imageSource, dispatch };
}
