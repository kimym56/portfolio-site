"use client";

import { ScanFace } from "lucide-react";
import { useSyncExternalStore } from "react";
import { CHARACTER_DEBUG_STORAGE_KEY } from "@/lib/dev-features";
import styles from "./grid-overlay-toggle.module.css";

const getVisible = () => document.documentElement.dataset.characterDebug === "visible";
const getServerVisible = () => false;

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-character-debug"] });
  return () => observer.disconnect();
}

export function CharacterDebugToggle() {
  const visible = useSyncExternalStore(subscribe, getVisible, getServerVisible);

  function toggle() {
    const state = getVisible() ? "hidden" : "visible";
    document.documentElement.dataset.characterDebug = state;
    try {
      window.localStorage.setItem(CHARACTER_DEBUG_STORAGE_KEY, state);
    } catch {
      // The toggle still works when persistence is blocked by the browser.
    }
  }

  return (
    <button
      aria-label="Toggle cursor debug overlay"
      aria-pressed={visible}
      data-dev-feature=""
      className={styles.button}
      title="Toggle cursor debug overlay"
      type="button"
      onClick={toggle}
    >
      <ScanFace aria-hidden="true" className={styles.icon} focusable="false" size={18} />
    </button>
  );
}
