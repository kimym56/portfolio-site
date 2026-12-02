"use client";

import { SlidersHorizontal } from "lucide-react";
import { useId } from "react";
import { DEFAULT_THEME_MOTION, type ThemeMotionSettings } from "@/lib/theme-transition";
import styles from "./theme-motion-controls.module.css";
import toggleStyles from "./theme-toggle.module.css";

export function ThemeMotionControls({ settings, onChange, onPlay }: {
  settings: ThemeMotionSettings;
  onChange: (settings: ThemeMotionSettings) => void;
  onPlay: (theme: "light" | "dark") => void;
}) {
  const id = useId();
  return (
    <details className={styles.tools} data-dev-feature="" onKeyDown={event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }
    }}>
      <summary className={toggleStyles.button} aria-label="Theme motion controls" title="Theme motion controls">
        <SlidersHorizontal size={16} aria-hidden="true" />
      </summary>
      <div className={styles.panel}>
        <h2>Theme motion</h2>
        <label htmlFor={`${id}-duration`}>Duration <output>{settings.duration} ms</output></label>
        <input id={`${id}-duration`} type="range" min="100" max="1600" step="10" value={settings.duration}
          onChange={event => onChange({ ...settings, duration: Number(event.currentTarget.value) })} />
        <label htmlFor={`${id}-easing`}>Easing</label>
        <select id={`${id}-easing`} value={settings.easing} onChange={event => onChange({ ...settings, easing: event.currentTarget.value })}>
          <option value={DEFAULT_THEME_MOTION.easing}>Expressive ease-in-out (default)</option>
          <option value="cubic-bezier(0.25, 0.46, 0.45, 0.94)">Responsive ease-out</option>
          <option value="cubic-bezier(0.645, 0.045, 0.355, 1)">Ease-in-out cubic</option>
          <option value="ease">Ease</option>
          <option value="linear">Linear (inspect timing)</option>
        </select>
        <label htmlFor={`${id}-speed`}>Playback speed</label>
        <select id={`${id}-speed`} value={settings.playbackRate} onChange={event => onChange({ ...settings, playbackRate: Number(event.currentTarget.value) })}>
          <option value="1">1× · Normal</option>
          <option value="0.5">0.5× · Half speed</option>
          <option value="0.25">0.25× · Quarter speed</option>
          <option value="0.1">0.1× · Very slow</option>
        </select>
        <p>{settings.duration} ms at {settings.playbackRate}× = {Math.round(settings.duration / settings.playbackRate)} ms playback</p>
        <div className={styles.actions}>
          <button type="button" onClick={() => onPlay("dark")}>Play sunset</button>
          <button type="button" onClick={() => onPlay("light")}>Play sunrise</button>
        </div>
        <button type="button" onClick={() => onChange({ ...DEFAULT_THEME_MOTION })}>Reset defaults</button>
        <p>Temporary values apply to the next playback. Reduced motion still applies.</p>
      </div>
    </details>
  );
}
