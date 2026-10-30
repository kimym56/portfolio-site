"use client";

import { useId, useState } from "react";
import type { ProjectBehindStoryContent } from "@/lib/projects";
import styles from "./project-behind-story.module.css";

interface ProjectBehindStoryProps {
  projectTitle: string;
  story: ProjectBehindStoryContent;
  shouldReduceMotion?: boolean;
}

export function ProjectBehindStory({
  projectTitle,
  story,
  shouldReduceMotion = false,
}: ProjectBehindStoryProps) {
  const id = useId();
  const [animateEntry, setAnimateEntry] = useState(false);
  return (
    <details
      className={styles.note}
      data-testid="project-behind-story"
      data-animate={animateEntry && !shouldReduceMotion}
      data-reduced-motion={shouldReduceMotion}
    >
      <summary
        className={styles.summary}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-teaser`}
        onClick={(event) => setAnimateEntry(event.detail > 0)}
      >
        <span className={styles.label} id={`${id}-label`}>
          Behind the project · {projectTitle}
        </span>
        <span className={styles.teaser} id={`${id}-teaser`}>{story.teaser}</span>
        <span className={styles.action} aria-hidden="true">
          <span className={styles.openAction}>Read story ↗</span>
          <span className={styles.closeAction}>Hide story ↑</span>
        </span>
      </summary>
      <div className={styles.body} data-testid="project-behind-story-body">
        <section><h4>Constraint</h4><p>{story.constraint}</p></section>
        <section><h4>Decision</h4><p>{story.decision}</p></section>
        <section><h4>Reflection</h4><p>{story.reflection}</p></section>
      </div>
    </details>
  );
}
