"use client";

import { Grid3x3 } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  GRID_OVERLAY_STORAGE_KEY,
  normalizeGridOverlayState,
  type GridOverlayState,
} from "@/lib/grid-overlay";
import styles from "./grid-overlay-toggle.module.css";

function applyGridOverlayState(state: GridOverlayState) {
  document.documentElement.dataset.gridOverlay = state;
  window.localStorage.setItem(GRID_OVERLAY_STORAGE_KEY, state);
}

function getCurrentGridOverlayState(): GridOverlayState {
  return normalizeGridOverlayState(document.documentElement.dataset.gridOverlay);
}

function subscribeGridOverlay(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-grid-overlay"],
  });
  return () => observer.disconnect();
}

export function GridOverlayToggle() {
  const isVisible = useSyncExternalStore(
    subscribeGridOverlay,
    () => getCurrentGridOverlayState() === "visible",
    () => false,
  );

  const handleToggle = () => {
    const nextState: GridOverlayState =
      getCurrentGridOverlayState() === "visible" ? "hidden" : "visible";

    applyGridOverlayState(nextState);
  };

  return (
    <button
      aria-label="Toggle grid overlay"
      aria-pressed={isVisible}
      data-dev-feature=""
      className={styles.button}
      title="Toggle grid overlay"
      type="button"
      onClick={handleToggle}
    >
      <Grid3x3
        aria-hidden="true"
        className={styles.icon}
        focusable="false"
        size={18}
      />
    </button>
  );
}
