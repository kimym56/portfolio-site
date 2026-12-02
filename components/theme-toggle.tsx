"use client";

import { Moon, Sun } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";
import { useDevFeaturesEnabled } from "./dev-features-toggle";
import { animateThemeOrbit, DEFAULT_THEME_MOTION, type ThemeMotionSettings } from "@/lib/theme-transition";
import { ThemeMotionControls } from "./theme-motion-controls";
import styles from "./theme-toggle.module.css";

type Theme = "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem("site_theme", theme);
}

function getCurrentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export function useSiteTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getCurrentTheme, () => "light");
}

export function ThemeToggle({
  motion = DEFAULT_THEME_MOTION,
  onMotionChange,
  enableViewTransitionNames = true,
}: {
  motion?: ThemeMotionSettings;
  onMotionChange?: (settings: ThemeMotionSettings) => void;
  enableViewTransitionNames?: boolean;
} = {}) {
  const transition = useRef<ViewTransition | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const devFeaturesEnabled = useDevFeaturesEnabled();

  const changeTheme = (animate: boolean, replay?: Theme) => {
    transition.current?.skipTransition();
    if (replay) applyTheme(replay === "dark" ? "light" : "dark");
    const updateTheme = () => {
      applyTheme(replay ?? (getCurrentTheme() === "light" ? "dark" : "light"));
    };

    // WebKit's View Transitions omit top-layer <dialog:modal> elements from root snapshots,
    // which causes the page behind the open mobile menu to show through during the transition.
    const inOpenModal = Boolean(button.current?.closest("dialog[open]"));
    const isWebKit =
      typeof navigator !== "undefined" &&
      /Safari/.test(navigator.userAgent) &&
      !/Chrome|Chromium|Edg|CriOS|FxiOS/.test(navigator.userAgent);

    if (
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !animate ||
      (inOpenModal && isWebKit)
    ) {
      updateTheme();
      return;
    }

    const trigger = button.current!.querySelector("svg")!.getBoundingClientRect();
    const nextTransition = document.startViewTransition(updateTheme);
    transition.current = nextTransition;
    void nextTransition.ready.then(() => {
      if (transition.current !== nextTransition) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        nextTransition.skipTransition();
        return;
      }
      animateThemeOrbit(nextTransition, getCurrentTheme(), trigger, motion);
      // Superseded transitions reject ready, but still apply their theme update.
    }).catch(() => {});
  };

  return (
    <><button
      ref={button}
      aria-label="Toggle color theme"
      className={styles.button}
      title="Toggle color theme"
      type="button"
      onClick={event => changeTheme(event.detail !== 0)}
    >
      <Sun
        aria-hidden="true"
        className={`${styles.icon} ${styles.sun}`}
        focusable="false"
        size={18}
        strokeWidth={1.8}
        style={enableViewTransitionNames ? { viewTransitionName: "theme-sun" } : undefined}
      />
      <Moon
        aria-hidden="true"
        className={`${styles.icon} ${styles.moon}`}
        focusable="false"
        size={18}
        strokeWidth={1.8}
        style={enableViewTransitionNames ? { viewTransitionName: "theme-moon" } : undefined}
      />
    </button>
      {(process.env.NODE_ENV === "development" || devFeaturesEnabled) && onMotionChange ? (
        <ThemeMotionControls settings={motion} onChange={onMotionChange} onPlay={theme => changeTheme(true, theme)} />
      ) : null}
    </>
  );
}
