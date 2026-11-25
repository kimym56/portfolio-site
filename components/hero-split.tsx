"use client";

import { RotatingRole } from "@/components/rotating-role";
import { HeroIntro } from "@/components/hero-intro";
import CursorTrackingCharacter from "@/components/cursor-tracking-character";
import { useDevFeaturesEnabled } from "@/components/dev-features-toggle";
import type { HomeCopy } from "@/types/site";
import { useRotationPlayback, RotationTimer } from "./rotation-playback";
import styles from "./hero-split.module.css";

const NO_IMAGES: string[] = [];

export function HeroSplit({ copy }: { copy: HomeCopy }) {
  const devFeaturesEnabled = useDevFeaturesEnabled();
  const { activeIndex, transitioning, playbackAllowed, holdDeadline, holdMs, timerStatus, dispatch } =
    useRotationPlayback(copy.roles.length, NO_IMAGES, true);

  return (
    <section className={`${styles.hero} layout-frame`} data-transitioning={transitioning}>
      <div className={styles.copy}>
        <div className={styles.greetingGroup}>
          {(process.env.NODE_ENV === "development" || devFeaturesEnabled) && (
            <RotationTimer
              key={`${activeIndex}:${timerStatus}`}
              deadline={holdDeadline}
              durationMs={holdMs}
              status={timerStatus}
            />
          )}
          <p className={styles.greeting}>Hi :)</p>
        </div>
        <h1 className={styles.title}>
          <RotatingRole
            prefix={copy.rolePrefix}
            roles={copy.roles}
            activeIndex={activeIndex}
            reducedMotion={!playbackAllowed}
            onTransitionComplete={index => dispatch({ type: "complete", index, part: "textDone" })}
          />
        </h1>
        <p className={styles.name}>{copy.name}</p>
        <HeroIntro />
      </div>
      <div className={styles.visual}>
        <CursorTrackingCharacter className="home-character" />
      </div>
    </section>
  );
}
