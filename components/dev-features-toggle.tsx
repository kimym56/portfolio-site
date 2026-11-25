"use client";

import { CodeXml } from "lucide-react";
import { useSyncExternalStore } from "react";
import { DEV_FEATURES_STORAGE_KEY } from "@/lib/dev-features";
import styles from "./grid-overlay-toggle.module.css";

const getVisible = () => document.documentElement.dataset.devFeatures !== "hidden";
const getServerVisible = () => true;
const getExplicitlyVisible = () => document.documentElement.dataset.devFeatures === "visible";
const getServerExplicitlyVisible = () => false;
const getActive = () => {
  const state = document.documentElement.dataset.devFeatures;
  if (state === "visible") return true;
  if (state === "hidden") return false;
  return process.env.NODE_ENV === "development";
};
const getServerActive = () => process.env.NODE_ENV === "development";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-dev-features"] });
  return () => observer.disconnect();
}

export function useDevFeaturesEnabled(): boolean {
  return useSyncExternalStore(subscribe, getExplicitlyVisible, getServerExplicitlyVisible);
}

export function useDevFeaturesActive(): boolean {
  return useSyncExternalStore(subscribe, getActive, getServerActive);
}

export function setDevFeaturesVisible(visible: boolean): void {
  const state = visible ? "visible" : "hidden";
  document.documentElement.dataset.devFeatures = state;
  try {
    window.localStorage.setItem(DEV_FEATURES_STORAGE_KEY, state);
  } catch {
    // The toggle still works when persistence is blocked by the browser.
  }
}

export function toggleDevFeaturesVisible(): void {
  setDevFeaturesVisible(!getActive());
}

export function DevFeaturesToggle() {
  const visible = useSyncExternalStore(subscribe, getVisible, getServerVisible);

  function toggle() {
    setDevFeaturesVisible(!getVisible());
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
