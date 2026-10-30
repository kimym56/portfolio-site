"use client";

import { CodeXml } from "lucide-react";
import { useSyncExternalStore } from "react";
import { DEV_FEATURES_STORAGE_KEY } from "@/lib/dev-features";
import styles from "./grid-overlay-toggle.module.css";

const getVisible = () => document.documentElement.dataset.devFeatures !== "hidden";
const getServerVisible = () => true;

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-dev-features"] });
  return () => observer.disconnect();
}

export function DevFeaturesToggle() {
  const visible = useSyncExternalStore(subscribe, getVisible, getServerVisible);

  function toggle() {
    const state = getVisible() ? "hidden" : "visible";
    document.documentElement.dataset.devFeatures = state;
    try {
      window.localStorage.setItem(DEV_FEATURES_STORAGE_KEY, state);
    } catch {
      // The toggle still works when persistence is blocked by the browser.
    }
  }

  return (
    <button
      aria-label="Toggle dev features"
      aria-pressed={visible}
      className={styles.button}
      title="Toggle dev features"
      type="button"
      onClick={toggle}
    >
      <CodeXml aria-hidden="true" className={styles.icon} focusable="false" size={18} />
    </button>
  );
}
