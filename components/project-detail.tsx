"use client";

import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { DevFeaturesToggle } from "@/components/dev-features-toggle";
import { ProjectPapers } from "@/components/project-papers";
import { ProjectImageLightbox } from "@/components/project-image-lightbox";
import { ProjectMediaComparison } from "@/components/project-media-comparison";
import { useSiteTheme } from "@/components/theme-toggle";
import { createPortal } from "react-dom";
import type {
  ProjectItem,
  ProjectMediaItem,
  ProjectReferenceLink,
  ProjectReferenceMedia,
} from "@/lib/projects";
import styles from "./project-detail.module.css";

interface ProjectDetailProps {
  animateOnFirstOpen?: boolean;
  project: ProjectItem;
  backLabel: string;
  shouldReduceMotion?: boolean;
  visitLabel: string;
  onBack: () => void;
}

interface DetailSectionViewModel {
  id: string;
  title: string;
  body?: ReactNode;
  reference?: string;
  implementation?: string;
  referencePrefix?: string;
  referenceLinks?: ProjectReferenceLink[];
}

type ProjectComparisonMedia = ProjectMediaItem | ProjectReferenceMedia;
type ProjectVideoComparisonMedia = Extract<ProjectMediaItem, { type: "video" }> & {
  referenceMedia: Extract<ProjectReferenceMedia, { type: "video" }>;
};
type ProjectStandaloneImage = Extract<ProjectMediaItem, { type: "image" }>;

const desktopPaperQuery = "(min-width: 1000px)";
const subscribeDesktopPaper = (listener: () => void) => {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(desktopPaperQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const getDesktopPaper = () => typeof window.matchMedia !== "function" || window.matchMedia(desktopPaperQuery).matches;
const getServerDesktopPaper = () => true;

function getProjectPeriod(project: ProjectItem): string | null {
  for (const entry of project.details.meta) {
    const colonIndex = entry.indexOf(":");
    if (colonIndex === -1) continue;
    const key = entry.slice(0, colonIndex).trim().toLowerCase();
    if (key === "period") {
      const value = entry.slice(colonIndex + 1).trim();
      return value || null;
    }
  }
  return null;
}

export function ProjectDetail({
  animateOnFirstOpen = false,
  project,
  backLabel,
  shouldReduceMotion = false,
  visitLabel,
  onBack,
}: ProjectDetailProps) {
  const panelRef = useRef<HTMLElement | null>(null);
  const theme = useSiteTheme();
  const completedRowRevealKeyRef = useRef<string | null>(null);
  const comparisonVisibilityRef = useRef<Record<number, number>>({});
  const [revealedRows, setRevealedRows] = useState<{
    key: string;
    visible: Record<number, true>;
  }>({ key: "", visible: {} });
  const [activeComparisonIndex, setActiveComparisonIndex] = useState<number | null>(
    null,
  );
  const [preview, setPreview] = useState<ProjectStandaloneImage | null>(null);
  const desktopPaper = useSyncExternalStore(subscribeDesktopPaper, getDesktopPaper, getServerDesktopPaper);
  const [desktopSplitStory, setSplitStory] = useState(true);
  const splitStory = desktopPaper && desktopSplitStory;
  const [animateLayout, setAnimateLayout] = useState(false);
  const closeLightbox = useCallback(() => setPreview(null), []);
  const resolvedActiveComparisonIndex = shouldReduceMotion
    ? null
    : activeComparisonIndex;
  const defaultDetailSections = [
    {
      id: "project-overview",
      title: "Purpose",
      body: <p className={styles.sectionBody}>{project.details.whatThisProjectIs}</p>,
    },
    {
      id: "scope-contribution",
      title: "My contribution",
      body: <p className={styles.sectionBody}>{project.details.whatIFocusedOn}</p>,
    },
    {
      id: "implementation",
      title: "Delivered scope",
      body: <p className={styles.sectionBody}>{project.details.implementation}</p>,
    },
    {
      id: "project-meta",
      title: "Project facts",
      body: (
        <ul className={styles.metaList}>
          {project.details.meta.map((item) => (
            <li key={item} className={styles.metaItem}>
              {item}
            </li>
          ))}
        </ul>
      ),
    },
  ];
  const detailSections: DetailSectionViewModel[] =
    project.detailSections ?? defaultDetailSections;
  const detailSectionCount = detailSections.length;
  const mediaCount = project.media?.length ?? 0;
  const perspectiveCount = project.uxPerspective?.length ?? 0;
  const rowRevealKey = `${project.id}:${detailSectionCount}:${mediaCount}:${perspectiveCount}`;
  const entryStaggerClassName = (step: 0 | 1 | 2 | 3) =>
    animateOnFirstOpen ? `page-stagger page-stagger-${step}` : "";

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    delete panel.dataset.rowReveal;
    const motionPreference = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : undefined;
    if (shouldReduceMotion || motionPreference?.matches) {
      completedRowRevealKeyRef.current = rowRevealKey;
      return;
    }
    if (completedRowRevealKeyRef.current === rowRevealKey || typeof IntersectionObserver === "undefined") return;

    const detailRows = Array.from(
      panel.querySelectorAll<HTMLElement>("[data-detail-row-index]"),
    );
    if (detailRows.length === 0) return;

    let observer: IntersectionObserver | undefined;
    let disposed = false;
    const focusRevealedRows = new Set<HTMLElement>();

    function revealRows(visibleIndexes: number[]) {
      if (disposed || visibleIndexes.length === 0) return;
      setRevealedRows((current) => {
        let changed = false;
        const next = current.key === rowRevealKey ? { ...current.visible } : {};
        for (const index of visibleIndexes) {
          if (!next[index]) {
            next[index] = true;
            changed = true;
          }
        }
        if (!changed && current.key === rowRevealKey) return current;
        return { key: rowRevealKey, visible: next };
      });
    }

    function revealFocusedRow(event: FocusEvent) {
      if (disposed || !(event.target instanceof Element)) return;
      const row = event.target.closest<HTMLElement>("[data-detail-row-index]");
      if (!row || !panel?.contains(row)) return;
      // Keep keyboard-revealed content static after focus leaves the row.
      row.dataset.rowFocusRevealed = "true";
      focusRevealedRows.add(row);
      observer?.unobserve(row);
      revealRows([Number(row.dataset.detailRowIndex)]);
    }

    function disposeEnhancement() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      panel?.removeEventListener("focusin", revealFocusedRow);
      motionPreference?.removeEventListener("change", finishForReducedMotion);
      for (const row of focusRevealedRows) delete row.dataset.rowFocusRevealed;
      if (panel) delete panel.dataset.rowReveal;
    }

    function finishForReducedMotion(event: MediaQueryListEvent) {
      if (!event.matches) return;
      // Finish decorative reveals for this project; restoring motion must not replay them.
      completedRowRevealKeyRef.current = rowRevealKey;
      disposeEnhancement();
    }

    try {
      observer = new IntersectionObserver((entries) => {
        if (disposed) return;
        const visibleIndexes: number[] = [];
        for (const entry of entries) {
          const rowIndex = entry.target.getAttribute("data-detail-row-index");
          if (rowIndex === null || !entry.isIntersecting) continue;
          visibleIndexes.push(Number(rowIndex));
          observer?.unobserve(entry.target);
        }
        revealRows(visibleIndexes);
      }, { rootMargin: "0px", threshold: 0 });
      for (const row of detailRows) observer.observe(row);
      panel.addEventListener("focusin", revealFocusedRow);
      motionPreference?.addEventListener("change", finishForReducedMotion);
      panel.dataset.rowReveal = "enabled";
    } catch {
      disposeEnhancement();
      return;
    }
    return disposeEnhancement;
  }, [detailSectionCount, mediaCount, project.id, rowRevealKey, shouldReduceMotion]);

  function isVideoComparisonMedia(
    item: ProjectMediaItem,
  ): item is ProjectVideoComparisonMedia {
    return item.type === "video" && item.referenceMedia?.type === "video";
  }

  useEffect(() => {
    if (shouldReduceMotion || typeof IntersectionObserver === "undefined") {
      comparisonVisibilityRef.current = {};
      return;
    }

    const comparisonFigures = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>("figure[data-comparison-index]") ??
        [],
    )
      .map((figure) => {
        const comparisonIndex = figure.getAttribute("data-comparison-index");

        return comparisonIndex ? { figure, index: Number(comparisonIndex) } : null;
      })
      .filter((entry): entry is { figure: HTMLElement; index: number } => entry !== null);

    if (comparisonFigures.length === 0) {
      comparisonVisibilityRef.current = {};
      return;
    }

    comparisonVisibilityRef.current = Object.fromEntries(
      comparisonFigures.map(({ index }) => [index, 0]),
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const comparisonIndex = entry.target.getAttribute("data-comparison-index");

          if (comparisonIndex) {
            comparisonVisibilityRef.current[Number(comparisonIndex)] = entry.isIntersecting
              ? entry.intersectionRatio
              : 0;
          }
        }

        let nextActiveIndex: number | null = null;
        let highestRatio = 0;

        for (const [comparisonIndex, ratio] of Object.entries(
          comparisonVisibilityRef.current,
        )) {
          if (ratio > highestRatio) {
            highestRatio = ratio;
            nextActiveIndex = Number(comparisonIndex);
          }
        }

        setActiveComparisonIndex(highestRatio >= 0.45 ? nextActiveIndex : null);
      },
      {
        rootMargin: "-10% 0px -10% 0px",
        threshold: [0, 0.25, 0.45, 0.6, 0.75, 1],
      },
    );

    for (const { figure } of comparisonFigures) {
      observer.observe(figure);
    }

    return () => {
      observer.disconnect();
    };
  }, [project.media, shouldReduceMotion]);

  useEffect(() => {
    const comparisonFigures = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>("figure[data-comparison-index]") ??
        [],
    );

    for (const figure of comparisonFigures) {
      const comparisonIndex = figure.getAttribute("data-comparison-index");
      const index = comparisonIndex ? Number(comparisonIndex) : -1;
      const videos = Array.from(figure.querySelectorAll<HTMLVideoElement>("video"));

      for (const video of videos) {
        if (!video) {
          continue;
        }

        if (resolvedActiveComparisonIndex !== index) {
          video.pause();
          continue;
        }

        const playPromise = video.play();

        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      }
    }
  }, [resolvedActiveComparisonIndex]);

  function getMediaOrientation(item: ProjectMediaItem) {
    return item.width && item.height && item.height > item.width
      ? "portrait"
      : "landscape";
  }

  function getMediaAccessibilityLabel(
    item: ProjectComparisonMedia,
    fallback: string,
  ) {
    if (item.type === "image") {
      return item.label ?? item.alt ?? fallback;
    }

    return "ariaLabel" in item ? item.ariaLabel : item.label;
  }

  function renderReferenceLinks(section: DetailSectionViewModel) {
    const links = section.referenceLinks ?? [];
    return (
      <>
        <span>{section.referencePrefix ?? "Inspired by "}</span>
        {links.map((link, index) => (
          <Fragment key={link.url}>
            {index > 0
              ? index === links.length - 1
                ? links.length === 2
                  ? " and "
                  : ", and "
                : ", "
              : null}
            <a
              href={link.url}
              className={styles.referenceLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.label}
            </a>
          </Fragment>
        ))}
        <span>.</span>
      </>
    );
  }

  function renderSectionBody(section: DetailSectionViewModel) {
    if (section.reference || section.implementation) {
      return (
        <div className={styles.sectionBlocks}>
          {section.body ? (
            <p className={styles.sectionBody}>{section.body}</p>
          ) : null}
          {section.reference ? (
            <div className={styles.sectionBlock}>
              <p className={styles.sectionLabel}>Original reference</p>
              <p className={styles.sectionBody}>{section.reference}</p>
            </div>
          ) : null}
          {section.implementation ? (
            <div className={styles.sectionBlock}>
              <p className={styles.sectionLabel}>My Mimesis implementation</p>
              <p className={styles.sectionBody}>{section.implementation}</p>
            </div>
          ) : null}
        </div>
      );
    }

    if (typeof section.body === "string") {
      return <p className={styles.sectionBody}>{section.body}</p>;
    }

    return section.body;
  }

  function renderComparisonMedia(
    item: ProjectComparisonMedia,
    options?: {
      preload?: "auto" | "metadata";
    },
  ) {
    if (item.type === "image") {
      return (
        <Image
          className={styles.mediaComparisonImage}
          src={item.src}
          alt={item.alt}
          fill
          sizes="(max-width: 859px) 100vw, 50vw"
          unoptimized
        />
      );
    }

    return (
      <video
        className={styles.mediaComparisonVideo}
        src={item.src}
        aria-label={getMediaAccessibilityLabel(item, "Project comparison preview")}
        width={item.width}
        height={item.height}
        loop
        muted
        playsInline
        preload={options?.preload ?? "metadata"}
      />
    );
  }

  function renderMedia(item: NonNullable<ProjectItem["media"]>[number], index: number) {
    const section = detailSections[index];
    const mediaOrientation = getMediaOrientation(item);
    const mediaAspectRatio =
      item.width && item.height ? `${item.width} / ${item.height}` : undefined;
    const isActiveComparison = resolvedActiveComparisonIndex === index;
    const isVideoComparison = isVideoComparisonMedia(item);

    return (
      <figure
        className={styles.mediaCard}
        data-row-reveal-part="secondary"
        data-comparison-index={isVideoComparison ? index : undefined}
        data-media-comparison={item.referenceMedia ? "true" : undefined}
        data-media-orientation={mediaOrientation}
        data-playback-state={
          isVideoComparison ? (isActiveComparison ? "active" : "idle") : undefined
        }
        onMouseEnter={
          isVideoComparison && !shouldReduceMotion
            ? () => setActiveComparisonIndex(index)
            : undefined
        }
      >
        {item.referenceMedia ? (
          <ProjectMediaComparison
            key={item.src}
            aspectRatio={mediaAspectRatio}
            label={item.caption}
            originalDescription={getMediaAccessibilityLabel(item.referenceMedia, "Original preview")}
            originalLabel={item.referenceMedia.label}
            original={renderComparisonMedia(item.referenceMedia, {
              preload: isActiveComparison ? "auto" : "metadata",
            })}
          >
            {renderComparisonMedia(item, {
              preload: isActiveComparison ? "auto" : "metadata",
            })}
          </ProjectMediaComparison>
        ) : item.type === "image" ? (
          <div className={styles.mediaImageFrame}>
            <button
              type="button"
              className={styles.mediaImageButton}
              aria-label={`View larger image: ${item.alt}`}
              onClick={() => setPreview(item)}
            >
              <Image
                className={styles.mediaImage}
                src={theme === "light" && item.lightSrc ? item.lightSrc : item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                sizes={
                  mediaOrientation === "portrait"
                    ? "(max-width: 720px) 100vw, 24rem"
                    : "(max-width: 720px) 100vw, 50vw"
                }
              />
            </button>
          </div>
        ) : (
          <video
            className={styles.mediaVideo}
            src={item.src}
            aria-label={item.label}
            width={item.width}
            height={item.height}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
          />
        )}
        <figcaption className={styles.mediaCaption}>
          {section?.referenceLinks?.length
            ? renderReferenceLinks(section)
            : <span>{item.caption}</span>}
        </figcaption>
      </figure>
    );
  }

  const projectRows = detailSections.map((section, index) => {
    const mediaItem = project.media?.[index];
    const firstMediaSide = project.mediaStartSide ?? "right";
    const mediaSide = index % 2 === 0
      ? firstMediaSide
      : firstMediaSide === "right" ? "left" : "right";
    return (
      <section
        key={section.id}
        className={`${styles.detailRow} ${mediaItem ? styles.detailRowWithMedia : styles.detailRowTextOnly}`}
        data-detail-row-index={index}
        data-media-side={mediaItem ? mediaSide : undefined}
        data-row-visibility={
          shouldReduceMotion || (revealedRows.key === rowRevealKey && revealedRows.visible[index])
            ? "visible" : "hidden"
        }
        data-testid="project-detail-row"
      >
        <div className={styles.detailCopy} data-row-reveal-part="primary">
          <h3 className={styles.sectionTitle}>{section.title}</h3>
          {renderSectionBody(section)}
          {!mediaItem && section.referenceLinks?.length ? (
            <p className={styles.referenceLine}>{renderReferenceLinks(section)}</p>
          ) : null}
        </div>
        {mediaItem ? renderMedia(mediaItem, index) : null}
      </section>
    );
  });
  const projectContent = (
    <section
      className={[styles.detailRows, entryStaggerClassName(3)].filter(Boolean).join(" ")}
      aria-label={`${project.title} project details`}
    >
      {projectRows}
    </section>
  );

  const period = getProjectPeriod(project);

  return (
    <article
      className={styles.panel}
      data-paper-layout={project.uxPerspective ? (splitStory ? "split" : "layered") : undefined}
      data-layout-animate={animateLayout && desktopPaper && !shouldReduceMotion ? "true" : "false"}
      data-once-reveal={animateOnFirstOpen ? "animated" : "static"}
      data-testid="project-detail-panel"
      ref={panelRef}
    >
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.headerCopy}>
            <div
              className={[styles.headerTitleRow, entryStaggerClassName(0)]
                .filter(Boolean)
                .join(" ")}
              data-testid="project-detail-header-title-row"
            >
              <button
                className={styles.backButton}
                type="button"
                aria-label={backLabel}
                onClick={onBack}
              >
                <ArrowLeft aria-hidden="true" size="1rem" strokeWidth={2} />
                <span className={styles.backLabel} aria-hidden="true">{backLabel}</span>
              </button>
              <div className={styles.titleAndLink}>
                <h2 className={styles.title}>{project.title}</h2>
                <div className={styles.linkAndNote}>
                  <a
                    href={project.url}
                    className={styles.visitLink}
                    aria-label={`${visitLabel}: ${project.title}`}
                    aria-describedby={project.urlNote ? `${project.id}-url-note` : undefined}
                    title={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{project.urlLabel ?? new URL(project.url).hostname.replace(/^www\./, "")}</span>
                    <ArrowUpRight aria-hidden="true" size={12} strokeWidth={1.5} />
                  </a>
                  {project.urlNote ? (
                    <p id={`${project.id}-url-note`} className={styles.urlNote}>
                      * {project.urlNote}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
            <div className={styles.roleGroup}>
              <p
                className={[styles.role, entryStaggerClassName(1)].filter(Boolean).join(" ")}
                data-testid="project-detail-header-role"
              >
                {project.role}
              </p>
              {period ? (
                <p
                  className={[styles.rolePeriod, entryStaggerClassName(1)].filter(Boolean).join(" ")}
                  data-testid="project-detail-header-period"
                >
                  {period}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <section
          className={styles.summaryBlock}
          aria-labelledby={`${project.id}-summary`}
        >
          <p
            id={`${project.id}-summary`}
            className={[styles.summary, entryStaggerClassName(2)].filter(Boolean).join(" ")}
          >
            {project.details.mobileSummary ? (
              project.details.summary.startsWith(project.details.mobileSummary) ? (
                <>
                  <span className={styles.summaryLead}>{project.details.mobileSummary}</span>
                  <span className={styles.desktopSummaryTail}>
                    {project.details.summary.slice(project.details.mobileSummary.length)}
                  </span>
                </>
              ) : (
                <>
                  <span className={styles.desktopSummary}>{project.details.summary}</span>
                  <span className={styles.mobileSummary}>{project.details.mobileSummary}</span>
                </>
              )
            ) : project.id === "website" ? (
              <span>{project.details.summary}</span>
            ) : (
              project.details.summary
            )}
          </p>
          {project.id === "website" ? (
            <div className={[styles.devFeatureNote, entryStaggerClassName(2)].filter(Boolean).join(" ")}>
              <DevFeaturesToggle />
              <span>Try the dev features</span>
            </div>
          ) : null}
        </section>
      </header>

      {project.uxPerspective ? (
        <ProjectPapers
          projectTitle={project.title}
          perspective={project.uxPerspective}
          onImagePreview={(image) => setPreview({ type: "image", ...image })}
          split={splitStory}
          animateLayout={animateLayout && desktopPaper}
          shouldReduceMotion={shouldReduceMotion}
          revealedPerspectiveRows={project.uxPerspective.map((_, index) =>
            shouldReduceMotion || (revealedRows.key === rowRevealKey && !!revealedRows.visible[detailSectionCount + index]),
          )}
          onToggleLayout={desktopPaper ? (event) => {
            setAnimateLayout(
              event.detail > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            );
            setSplitStory((current) => !current);
          } : undefined}
        >
          {projectRows}
        </ProjectPapers>
      ) : projectContent}

      {typeof document !== "undefined"
        ? createPortal(
            preview && (
              <ProjectImageLightbox
                key={preview.src}
                image={preview}
                shouldReduceMotion={shouldReduceMotion}
                onClose={closeLightbox}
              />
            ),
            document.body,
          )
        : null}
    </article>
  );
}
