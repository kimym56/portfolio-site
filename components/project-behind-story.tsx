"use client";

import { Columns2, CornerDownRight, Eye, EyeOff, Layers2 } from "lucide-react";
import dynamic from "next/dynamic";
import { Children, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ProjectBehindStoryContent } from "@/lib/projects";
import styles from "./project-behind-story.module.css";

const ProjectPaperControls = dynamic(() => import("./project-paper-controls"), { ssr: false });

const subscribePortal = () => () => {};

function PaperLayoutToggle({ split, stageId, animateLayout, shouldReduceMotion, onClick }: {
  split: boolean;
  stageId: string;
  animateLayout: boolean;
  shouldReduceMotion: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  // A body portal keeps fixed positioning independent of the paper/page transforms.
  const body = useSyncExternalStore<HTMLElement | null>(subscribePortal, () => document.body, () => null);
  return body ? createPortal(
    <div className={styles.paperRail} data-story-layout={split ? "split" : "layered"}
      data-layout-animate={animateLayout && !shouldReduceMotion} data-reduced-motion={shouldReduceMotion}>
      <span className={styles.toggleNote} aria-hidden="true" data-testid="paper-toggle-note">
        <span className={styles.toggleNoteText}>
          <span>{split ? "Layer the" : "Separate the"}</span>
          <span>papers</span>
        </span>
        <CornerDownRight size={32} strokeWidth={1.25} />
      </span>
      <button
        type="button"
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
      </button>
    </div>,
    body,
  ) : null;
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
          <PaperLayoutToggle split={split} stageId={`${id}-stage`} animateLayout={animateLayout}
            shouldReduceMotion={shouldReduceMotion} onClick={onToggleLayout} />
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
