"use client";

import { Columns2, Layers2 } from "lucide-react";
import dynamic from "next/dynamic";
import { Children, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSiteTheme } from "@/components/theme-toggle";
import { useDevFeaturesEnabled } from "./dev-features-toggle";
import type { ProjectPerspectiveContent, ProjectPerspectiveSection } from "@/lib/projects";
import { HandwrittenNote } from "./handwritten-note";
import { ProjectDrawing } from "./project-drawing";
import styles from "./project-papers.module.css";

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
  const [noteHistory, setNoteHistory] = useState({ split, changed: false });
  if (noteHistory.split !== split) setNoteHistory({ split, changed: true });
  const writeNote = !shouldReduceMotion && (!noteHistory.changed || animateLayout);
  return body ? createPortal(
    <div className={styles.paperRail} data-story-layout={split ? "split" : "layered"}
      data-layout-animate={animateLayout && !shouldReduceMotion} data-reduced-motion={shouldReduceMotion}>
      <span className={styles.toggleNote} aria-hidden="true" data-testid="paper-toggle-note"
        style={{ "--writing-delay": animateLayout ? "120ms" : "280ms" } as CSSProperties}>
        <span className="visually-hidden">{split ? "Try stacking them" : "Spread them out"}</span>
        <HandwrittenNote key={split ? "split" : "layered"} lines={split ? ["Try stacking", "them"] : ["Spread them", "out"]}
          arrow="right" align="right" animate={writeNote} />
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

interface ProjectPapersProps {
  projectTitle: string;
  perspective: ProjectPerspectiveSection[];
  onImagePreview: (image: NonNullable<ProjectPerspectiveSection["image"]>) => void;
  children: ReactNode;
  animateLayout?: boolean;
  split?: boolean;
  shouldReduceMotion?: boolean;
  revealedPerspectiveRows?: boolean[];
  onToggleLayout?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function ProjectPapers({
  projectTitle,
  perspective,
  onImagePreview,
  children,
  animateLayout = false,
  split = false,
  shouldReduceMotion = false,
  revealedPerspectiveRows,
  onToggleLayout,
}: ProjectPapersProps) {
  const theme = useSiteTheme();
  const devFeaturesEnabled = useDevFeaturesEnabled();
  const id = useId();
  const grainId = `paper-grain-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const noteRef = useRef<HTMLDivElement>(null);
  const rows = Children.toArray(children);
  const [contentState, setContentState] = useState({ split, lifted: false });
  // Separating the sheets resets the next stacking cycle.
  if (contentState.split !== split) setContentState({ split, lifted: false });
  const contentInFront = !split && (!animateLayout || shouldReduceMotion || contentState.lifted);

  useLayoutEffect(() => {
    if (split || !animateLayout || shouldReduceMotion) return;
    let cancelled = false;
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const sheet = noteRef.current?.querySelector('[data-testid="project-overview"]');
    // Follow the actual paper travel, including dev slow motion and reversals.
    const travel = sheet?.getAnimations().filter(animation =>
      (animation as CSSTransition).transitionProperty === "transform") ?? [];
    void Promise.allSettled(travel.map(animation => animation.finished)).then(() => {
      if (cancelled) return;
      // Let the stacked paper register before bringing its ink forward.
      revealTimer = setTimeout(() => setContentState({ split: false, lifted: true }), 250);
    });
    return () => {
      cancelled = true;
      clearTimeout(revealTimer);
    };
  }, [split, animateLayout, shouldReduceMotion]);

  function renderPerspectiveContent({ title, body, image }: ProjectPerspectiveContent) {
    return <>
      <h3 className={styles.perspectiveTitle} data-row-reveal-part="primary">{title}</h3>
      <p className={styles.perspectiveText} data-row-reveal-part="secondary">{body}</p>
      {image ? (
        <figure className={styles.perspectiveFigure} data-row-reveal-part="secondary">
          <button type="button" onClick={() => onImagePreview(image)} aria-label={`View larger image: ${image.alt}`}>
            <ProjectDrawing src={theme === "light" && image.lightSrc ? image.lightSrc : image.src} alt={image.alt} width={image.width} height={image.height} shouldReduceMotion={shouldReduceMotion} />
          </button>
          <figcaption>{image.caption}</figcaption>
        </figure>
      ) : null}
    </>;
  }

  function renderPerspectiveRow(section: ProjectPerspectiveSection, index: number) {
    const { title, subsections } = section;
    return (
      <section
        className={styles.perspectiveRow}
        style={{ gridRow: index * 3 + 3 }}
        key={title}
        aria-label={title}
        data-perspective-index={index}
        data-content-front={contentInFront}
        data-content-animate={contentInFront && animateLayout && !shouldReduceMotion}
        data-detail-row-index={rows.length + index}
        data-row-visibility={revealedPerspectiveRows?.[index] === false ? "hidden" : "visible"}
        data-row-focus-revealed={(Boolean(onToggleLayout) && contentInFront) || undefined}
      >
        {renderPerspectiveContent(section)}
        {subsections?.map(subsection => (
          <div className={styles.perspectiveSubsection} key={subsection.title}>
            {renderPerspectiveContent(subsection)}
          </div>
        ))}
      </section>
    );
  }

  return (
    <div
      className={styles.note}
      ref={noteRef}
      data-testid="project-papers"
      data-story-layout={split ? "split" : "layered"}
      data-layout-animate={animateLayout && !shouldReduceMotion}
      data-reduced-motion={shouldReduceMotion}
      data-front-sheet="overview"
      style={{
        "--paper-row-count": Math.max(rows.length, perspective.length),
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
      {process.env.NODE_ENV === "development" || devFeaturesEnabled ? <ProjectPaperControls targetRef={noteRef} split={split} /> : null}
      <div className={styles.stage} id={`${id}-stage`} data-testid="project-paper-stage">
        {/* Fade the original vellum above the back-page ink into an opaque
            composite below it, so contact gradually reveals crisp content. */}
        <div className={styles.perspectiveSurface} aria-hidden="true" />
        <div className={styles.overviewSurface} aria-hidden="true" data-testid="project-paper-surface" />
        <div className={`${styles.overviewSurface} ${styles.overviewVeil}`} aria-hidden="true" data-testid="project-paper-veil" />
        {onToggleLayout ? (
          <PaperLayoutToggle split={split} stageId={`${id}-stage`} animateLayout={animateLayout}
            shouldReduceMotion={shouldReduceMotion} onClick={onToggleLayout} />
        ) : null}
        <section className={styles.overview} aria-label={`${projectTitle} project details`} data-testid="project-overview">
          <span className={styles.liftShadow} aria-hidden="true" />
          <span className={styles.label}>Project overview</span>
          {rows.map((row, index) => (
            <div className={styles.projectRow} style={{ gridRow: `${index * 3 + 2} / span 3` }} key={index}>
              {row}
            </div>
          ))}
        </section>
        <section className={styles.perspective} aria-label={`Design decisions · ${projectTitle}`} data-ink-front={contentInFront}>
          <span className={styles.label}>Design decisions</span>
          <div className={styles.body} data-testid="project-ux-perspective">
            {perspective.map(renderPerspectiveRow)}
          </div>
        </section>
      </div>
    </div>
  );
}
