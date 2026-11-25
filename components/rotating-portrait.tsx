"use client";

import Image from "next/image";
import { domAnimation, LazyMotion, m, useAnimationControls } from "framer-motion";
import { useLayoutEffect, type ReactNode } from "react";
import { useDevFeaturesEnabled } from "./dev-features-toggle";
import { useRotationPlayback, RotationTimer } from "./rotation-playback";
import styles from "./hero-split.module.css";

function PortraitLayer({ shown, animate, active, onComplete, children }: {
  shown: boolean;
  animate: boolean;
  active: boolean;
  onComplete: () => void;
  children: ReactNode;
}) {
  const controls = useAnimationControls();
  useLayoutEffect(() => {
    const opacity = shown ? 1 : 0;
    if (animate) {
      void controls.start({ opacity, transition: { duration: 0.28, ease: [0.25, 1, 0.5, 1] } });
    } else {
      // Changing a tween's duration does not stop it. Set the settled value before paint.
      controls.set({ opacity });
    }
    return () => controls.stop();
  }, [animate, shown, controls]);

  return (
    <m.div
      className={styles.imageLayer}
      data-testid={active ? "hero-image-layer" : undefined}
      data-image-state={active ? "active" : shown ? "outgoing" : "pending"}
      initial={{ opacity: shown ? 1 : 0 }}
      animate={controls}
      onAnimationComplete={onComplete}
    >
      {children}
    </m.div>
  );
}

export function RotatingPortrait({ images, alt, className }: { images: string[]; alt: string; className?: string }) {
  const devFeaturesEnabled = useDevFeaturesEnabled();
  const { activeIndex, previousIndex, currentSource, transitioning, playbackAllowed,
    holdMs, timerStatus, holdDeadline, uniqueIndices, imageSource, dispatch } = useRotationPlayback(images.length, images, false);
  return (
    <div className={[styles.media, className].filter(Boolean).join(" ")} data-portrait-rotation="" data-transitioning={transitioning}>
      {(process.env.NODE_ENV === "development" || devFeaturesEnabled) && <RotationTimer key={`${activeIndex}:${timerStatus}`} deadline={holdDeadline} durationMs={holdMs} status={timerStatus} />}
      <LazyMotion features={domAnimation}>
        {uniqueIndices.map(index => {
          const src = imageSource(index);
          const active = src === currentSource;
          const shown = active || (transitioning && index === previousIndex);
          return (
            <PortraitLayer
              key={src}
              shown={shown}
              active={active}
              animate={playbackAllowed}
              onComplete={() => {
                if (active) dispatch({ type: "complete", index: activeIndex, part: "imageDone" });
              }}
            >
              <Image
                src={src}
                alt={active ? alt : ""}
                aria-hidden={active ? undefined : true}
                fill
                className={styles.image}
                priority={active}
                loading="eager"
                sizes="(max-width: 48rem) 100vw, 40vw"
                onLoad={async event => {
                  const image = event.currentTarget;
                  const source = image.currentSrc || image.src;
                  try {
                    await image.decode();
                    if (!image.isConnected || source !== (image.currentSrc || image.src)) return;
                    if (image.naturalWidth === 0) throw new Error("Empty portrait");
                    dispatch({ type: "ready", index, forIndex: activeIndex });
                  } catch {
                    if (image.isConnected && source === (image.currentSrc || image.src)) dispatch({ type: "fail" });
                  }
                }}
                onError={() => dispatch({ type: "fail" })}
              />
            </PortraitLayer>
          );
        })}
      </LazyMotion>
    </div>
  );
}
