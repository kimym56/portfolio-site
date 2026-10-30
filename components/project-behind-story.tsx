"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { ProjectBehindStoryContent } from "@/lib/projects";
import styles from "./project-behind-story.module.css";

interface ProjectBehindStoryProps {
  projectTitle: string;
  story: ProjectBehindStoryContent;
  children: ReactNode;
  shouldReduceMotion?: boolean;
}

export function ProjectBehindStory({
  projectTitle,
  story,
  children,
  shouldReduceMotion = false,
}: ProjectBehindStoryProps) {
  const id = useId();
  const revealButtonRef = useRef<HTMLButtonElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [split, setSplit] = useState(false);
  const [animateEntry, setAnimateEntry] = useState(false);

  function toggleStory(event: MouseEvent<HTMLButtonElement>) {
    setAnimateEntry(event.detail > 0);
    setRevealed((current) => !current);
  }

  return (
    <div
      className={styles.note}
      data-testid="project-behind-story"
      data-story-layout={split ? "split" : "layered"}
      data-revealed={revealed}
      data-animate={animateEntry && !shouldReduceMotion}
      data-reduced-motion={shouldReduceMotion}
    >
      <div className={styles.stage} id={`${id}-stage`}>
        <div className={styles.overview} data-testid="project-story-overview">{children}</div>
        <section className={styles.story} aria-label={`Behind story · ${projectTitle}`}>
          <div className={styles.controls}>
            <span className={styles.label}>Behind story</span>
            <button
              type="button"
              className={styles.viewButton}
              aria-label={split ? "Switch to layered view" : "Switch to split view"}
              aria-controls={`${id}-stage`}
              onClick={() => {
                setAnimateEntry(false);
                setSplit((current) => !current);
              }}
            >
              {split ? "Layered view" : "Split view"}
            </button>
          </div>

          <div className={styles.revealArea}>
            <button
              type="button"
              ref={revealButtonRef}
              className={styles.revealButton}
              aria-expanded={revealed}
              aria-controls={`${id}-body`}
              onClick={toggleStory}
            >
              {revealed ? <EyeOff size={14} strokeWidth={1.5} aria-hidden="true" /> : <Eye size={14} strokeWidth={1.5} aria-hidden="true" />}
              {revealed ? "Hide story" : "Reveal story"}
            </button>
            {!revealed ? (
              <button
                type="button"
                className={styles.mosaicButton}
                aria-label="Reveal Behind story from mosaic"
                aria-controls={`${id}-body`}
                aria-expanded={false}
                onClick={(event) => {
                  toggleStory(event);
                  revealButtonRef.current?.focus({ preventScroll: true });
                }}
              >
                <span className={styles.mosaic} aria-hidden="true" data-testid="story-mosaic">
                  {story.constraint}
                </span>
              </button>
            ) : null}

            <div className={styles.body} id={`${id}-body`} hidden={!revealed} data-testid="project-behind-story-body">
              <p>{story.constraint}</p>
              <p>{story.decision}</p>
              <p>{story.reflection}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
