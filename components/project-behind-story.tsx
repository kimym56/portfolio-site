"use client";

import { Columns2, Eye, EyeOff, Layers2 } from "lucide-react";
import { useScroll, useSpring, useVelocity } from "framer-motion";
import dynamic from "next/dynamic";
import { Children, useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { ProjectBehindStoryContent } from "@/lib/projects";
import styles from "./project-behind-story.module.css";

const ProjectPaperControls = dynamic(() => import("./project-paper-controls"), { ssr: false });

function PaperLayoutToggle({
  split,
  stageId,
  shouldReduceMotion,
  onClick,
}: {
  split: boolean;
  stageId: string;
  shouldReduceMotion: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const follow = useSpring(0, { stiffness: 260, damping: 32, mass: 0.5, restDelta: 0.1, restSpeed: 2 });

  useEffect(() => {
    const button = buttonRef.current;
    const rail = button?.parentElement;
    if (!button || !rail || shouldReduceMotion || typeof window.matchMedia !== "function") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let appliedOffset = 0;
    let pointerHeld = false;
    scrollY.jump(window.scrollY);
    const paused = () => shouldReduceMotion || reducedMotion.matches || button.matches(":focus-visible");
    const reset = () => {
      follow.jump(0);
      appliedOffset = 0;
      button.style.removeProperty("transform");
    };
    const stopFollowing = velocity.on("change", value => {
      if (pointerHeld || button.matches(":active")) return;
      follow.set(paused() ? 0 : Math.max(-18, Math.min(18, -value * 0.012)));
    });
    const render = (value: number) => {
      if (paused()) {
        appliedOffset = 0;
        button.style.removeProperty("transform");
        return;
      }
      const bounds = rail.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      const stickyTop = rect.top - appliedOffset;
      const offset = pointerHeld ? appliedOffset : value;
      appliedOffset = Math.max(bounds.top - stickyTop, Math.min(bounds.bottom - stickyTop - rect.height, offset));
      button.style.transform = Math.abs(appliedOffset) < 0.1 ? "" : `translateY(${appliedOffset}px)`;
      if (Math.abs(appliedOffset) < 0.1) appliedOffset = 0;
    };
    const stopRendering = follow.on("change", render);
    const stopClamping = scrollY.on("change", () => render(follow.get()));
    const hold = () => { pointerHeld = true; follow.jump(appliedOffset); };
    const release = () => { pointerHeld = false; follow.set(0); };
    const focus = () => { if (button.matches(":focus-visible")) reset(); };
    button.addEventListener("pointerenter", hold);
    button.addEventListener("pointerleave", release);
    button.addEventListener("focus", focus);
    reducedMotion.addEventListener("change", reset);
    return () => {
      stopFollowing();
      stopRendering();
      stopClamping();
      button.removeEventListener("pointerenter", hold);
      button.removeEventListener("pointerleave", release);
      button.removeEventListener("focus", focus);
      reducedMotion.removeEventListener("change", reset);
      reset();
    };
  }, [follow, scrollY, shouldReduceMotion, velocity]);

  return (
    <div className={styles.paperRail}>
      <button
        type="button"
        ref={buttonRef}
        className={styles.paperTab}
        aria-label={split ? "Switch to layered view" : "Switch to split view"}
        aria-pressed={!split}
        aria-controls={stageId}
        onClick={onClick}
      >
        <span className={styles.tabFace} aria-hidden="true">
          <Layers2 className={styles.iconLayer} size={20} strokeWidth={1.5} />
          <Columns2 className={styles.iconSplit} size={20} strokeWidth={1.5} />
        </span>
        <span className={styles.tabTooltip} aria-hidden="true">{split ? "Layer papers" : "Separate papers"}</span>
      </button>
    </div>
  );
}

interface ProjectBehindStoryProps {
  projectTitle: string;
  story: ProjectBehindStoryContent;
  children: ReactNode;
  animateLayout?: boolean;
  split?: boolean;
  shouldReduceMotion?: boolean;
  onToggleLayout?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function ProjectBehindStory({
  projectTitle,
  story,
  children,
  animateLayout = false,
  split = false,
  shouldReduceMotion = false,
  onToggleLayout,
}: ProjectBehindStoryProps) {
  const id = useId();
  const grainId = `paper-grain-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const noteRef = useRef<HTMLDivElement>(null);
  const revealButtonRef = useRef<HTMLButtonElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [animateEntry, setAnimateEntry] = useState(false);
  const rows = Children.toArray(children);
  const notes = (["constraint", "decision", "reflection"] as const).map((key) => ({
    title: story.titles[key],
    text: story[key],
  }));

  function toggleStory(event: MouseEvent<HTMLButtonElement>) {
    setAnimateEntry(event.detail > 0);
    setRevealed((current) => !current);
  }

  return (
    <div
      className={styles.note}
      ref={noteRef}
      data-testid="project-behind-story"
      data-story-layout={split ? "split" : "layered"}
      data-revealed={revealed}
      data-animate={animateEntry && !shouldReduceMotion}
      data-layout-animate={animateLayout && !shouldReduceMotion}
      data-reduced-motion={shouldReduceMotion}
      style={{
        "--paper-row-count": Math.max(rows.length, notes.length),
        "--paper-grain-filter": `url(#${grainId})`,
      } as CSSProperties}
    >
      <svg className={styles.filters} aria-hidden="true" focusable="false">
        <defs>
          <filter id={grainId} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" seed="7" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>
      {process.env.NODE_ENV === "development" ? <ProjectPaperControls targetRef={noteRef} split={split} /> : null}
      <div className={styles.stage} id={`${id}-stage`}>
        {onToggleLayout ? (
          <PaperLayoutToggle split={split} stageId={`${id}-stage`} shouldReduceMotion={shouldReduceMotion} onClick={onToggleLayout} />
        ) : null}
        <section className={styles.overview} aria-label={`${projectTitle} project details`} data-testid="project-story-overview">
          <span className={styles.liftShadow} aria-hidden="true" />
          <span className={styles.label}>Project</span>
          {rows.map((row, index) => (
            <div className={styles.projectRow} style={{ gridRow: `${index * 3 + 2} / span 3` }} key={index}>
              {row}
            </div>
          ))}
        </section>
        <section className={styles.story} aria-label={`Behind story · ${projectTitle}`}>
          <button
            type="button"
            ref={revealButtonRef}
            className={styles.revealButton}
            aria-label={revealed ? "Hide story" : "Reveal story"}
            title={revealed ? "Hide story" : "Reveal story"}
            aria-expanded={revealed}
            aria-controls={`${id}-body`}
            onClick={toggleStory}
          >
            {revealed ? <EyeOff size={14} strokeWidth={1.5} aria-hidden="true" /> : "Behind story"}
          </button>
          {!revealed ? (
            <div className={styles.revealArea}>
              {notes.map(({ title, text }, index) => (
                <section className={styles.storyRow} style={{ gridRow: index * 3 + 2 }} key={index}>
                  <button
                    type="button"
                    className={styles.mosaicButton}
                    aria-label={`Reveal Behind story from mosaic${index ? ` ${index + 1}` : ""}`}
                    aria-controls={`${id}-body`}
                    aria-expanded={false}
                    onClick={(event) => {
                      toggleStory(event);
                      revealButtonRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    <span className={styles.mosaic} aria-hidden="true" data-testid="story-mosaic">
                      <span className={styles.storyTitle}>{title}</span>
                      <span className={styles.storyText}>{text}</span>
                    </span>
                    <span className={styles.mosaicPrompt} aria-hidden="true"><Eye size={14} strokeWidth={1.5} />Reveal story</span>
                  </button>
                </section>
              ))}
            </div>
          ) : null}
          <div className={styles.body} id={`${id}-body`} hidden={!revealed} data-testid="project-behind-story-body">
            {notes.map(({ title, text }, index) => (
              <section className={styles.storyRow} style={{ gridRow: index * 3 + 2 }} key={index}>
                <h3 className={styles.storyTitle}>{title}</h3>
                <p className={styles.storyText}>{text}</p>
              </section>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
