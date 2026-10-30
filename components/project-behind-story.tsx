"use client";

import { Columns2, Eye, EyeOff, Layers } from "lucide-react";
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
  const [motion, setMotion] = useState<"reveal" | "layout" | null>(null);
  const mosaicWords = `${story.constraint} ${story.decision}`.split(/\s+/).slice(0, 72);

  function toggleStory(event: MouseEvent<HTMLButtonElement>) {
    setMotion(event.detail > 0 ? "reveal" : null);
    setRevealed((current) => !current);
  }

  return (
    <div
      className={styles.note}
      data-testid="project-behind-story"
      data-story-layout={split ? "split" : "layered"}
      data-revealed={revealed}
      data-motion={motion ?? "none"}
      data-animate={motion !== null && !shouldReduceMotion}
      data-reduced-motion={shouldReduceMotion}
    >
      <div className={styles.toolbar}>
        <span className={styles.eyebrow}>The work & the thinking</span>
        <button
          type="button"
          className={styles.viewButton}
          aria-label={split ? "Switch to layered view" : "Switch to split view"}
          aria-controls={`${id}-stage`}
          onClick={(event) => {
            setMotion(event.detail > 0 ? "layout" : null);
            setSplit((current) => !current);
          }}
        >
          {split ? <Layers size={15} aria-hidden="true" /> : <Columns2 size={15} aria-hidden="true" />}
          {split ? "Layered view" : "Split view"}
        </button>
      </div>

      <div className={styles.stage} id={`${id}-stage`}>
        <div className={styles.overview} data-testid="project-story-overview">{children}</div>
        <section className={styles.paper} aria-labelledby={`${id}-title`}>
          <header className={styles.paperHeader}>
            <div>
              <h4 className={styles.label} id={`${id}-title`}>Behind the project · {projectTitle}</h4>
              <p className={styles.teaser}>{story.teaser}</p>
            </div>
            <button
              type="button"
              ref={revealButtonRef}
              className={styles.revealButton}
              aria-expanded={revealed}
              aria-controls={`${id}-body`}
              onClick={toggleStory}
            >
              {revealed ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              {revealed ? "Hide story" : "Reveal story"}
            </button>
          </header>

          {!revealed ? (
            <button
              type="button"
              className={styles.mosaicButton}
              aria-label="Reveal mosaic story"
              aria-controls={`${id}-body`}
              aria-expanded={false}
              onClick={(event) => {
                toggleStory(event);
                revealButtonRef.current?.focus({ preventScroll: true });
              }}
            >
              <span className={styles.mosaic} aria-hidden="true" data-testid="story-mosaic">
                {mosaicWords.map((word, index) => (
                  <span key={index} style={{ width: `${Math.max(2, Math.min(word.length, 10)) * 0.45}em` }} />
                ))}
              </span>
              <span className={styles.mosaicHint}>Click the mosaic to reveal ↗</span>
            </button>
          ) : null}

          <div className={styles.body} id={`${id}-body`} hidden={!revealed} data-testid="project-behind-story-body">
            <section><h5>Constraint</h5><p>{story.constraint}</p></section>
            <section><h5>Decision</h5><p>{story.decision}</p></section>
            <section><h5>Reflection</h5><p>{story.reflection}</p></section>
          </div>
        </section>
      </div>
    </div>
  );
}
