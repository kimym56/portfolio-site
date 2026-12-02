"use client";

import { useSyncExternalStore } from "react";
import { InteractiveWord } from "./interactive-word";
import styles from "./hero-intro.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (listener: () => void) => {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const getReducedMotion = () => window.matchMedia(motionQuery).matches;
const serverReducedMotion = () => true;

export function HeroIntro() {
  const reduced = useSyncExternalStore(subscribeMotion, getReducedMotion, serverReducedMotion);
  return <section className={styles.intro} aria-label="A little about me">
    <p>I’m interested in <InteractiveWord kind="research" label="UX and HCI" reduced={reduced}>UX and HCI</InteractiveWord>, and I care about building products that feel useful and intuitive.</p>
    <p>I enjoy working between <InteractiveWord kind="design" label="design" reduced={reduced}>design</InteractiveWord>{" "}and <span className={styles.keepTogether}><InteractiveWord kind="code" label="frontend development" reduced={reduced}>frontend development</InteractiveWord>,</span> bringing <InteractiveWord kind="interaction" label="interaction" reduced={reduced}>interaction</InteractiveWord>, visual detail, and implementation together.</p>
    <span className={styles.invitation} aria-hidden="true"><svg viewBox="0 0 26 18"><path d="M1 13Q10 18 20 4M12 4l9-2-1 9" /></svg> a few words you can play with</span>
  </section>;
}
