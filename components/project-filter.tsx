"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ProjectDetail } from "@/components/project-detail";
import { ProjectGrid } from "@/components/project-grid";
import type { ProjectItem } from "@/lib/projects";
import type { ProjectType } from "@/types/site";
import styles from "./project-filter.module.css";

interface ProjectFilterProps {
  projects: ProjectItem[];
  labels: {
    work: string;
    side: string;
    visit: string;
  };
}

const TOGGLE_PILL_TRANSITION = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.7,
} as const;

export function ProjectFilter({ projects, labels }: ProjectFilterProps) {
  const shouldReduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const selectedProject = projects.find(project => project.id === searchParams.get("project")) ?? null;
  const [selected, setSelected] = useState<ProjectType>(selectedProject?.type ?? "work");
  const [tabRevealState, setTabRevealState] = useState<"animated" | "static">("static");
  const [tabRevealDirection, setTabRevealDirection] = useState<"forward" | "backward">(
    "forward",
  );
  const [detailRevealState, setDetailRevealState] = useState<"animated" | "static">(
    "static",
  );

  const filteredProjects = projects.filter((project) => project.type === selected);
  const backLabel = `Back to ${
    ((selectedProject?.type ?? selected) === "work" ? labels.work : labels.side).toLowerCase()
  }`;
  const togglePillTransition = shouldReduceMotion
    ? { duration: 0 }
    : TOGGLE_PILL_TRANSITION;

  function updateProjectUrl(projectId: string | null) {
    const url = new URL(window.location.href);
    if (projectId) url.searchParams.set("project", projectId);
    else url.searchParams.delete("project");
    if (url.href !== window.location.href) {
      window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }

  function handleCategoryChange(next: ProjectType) {
    if (next === selected) {
      return;
    }

    setTabRevealDirection(next === "side" ? "forward" : "backward");
    setSelected(next);
    updateProjectUrl(null);
    setDetailRevealState("static");
    setTabRevealState("animated");
  }

  function handleProjectSelect(project: ProjectItem) {
    setSelected(project.type);
    setDetailRevealState("animated");
    updateProjectUrl(project.id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <section
      className={styles.section}
      data-testid="project-filter"
      data-view={selectedProject ? "detail" : "list"}
    >
      {selectedProject ? (
        <ProjectDetail
          animateOnFirstOpen={detailRevealState === "animated"}
          project={selectedProject}
          backLabel={backLabel}
          key={selectedProject.id}
          shouldReduceMotion={Boolean(shouldReduceMotion)}
          visitLabel={labels.visit}
          onBack={() => {
            setSelected(selectedProject.type);
            setDetailRevealState("static");
            updateProjectUrl(null);
          }}
        />
      ) : (
        <>
          <div className={styles.toggles} role="group" aria-label="Project types">
            <div aria-hidden="true" className={styles.indicatorTrack}>
              <motion.span
                className={styles.activePill}
                data-active-tab={selected}
                data-testid="projects-toggle-indicator"
                transition={togglePillTransition}
                animate={{
                  left:
                    selected === "work"
                      ? "0rem"
                      : "calc(50% + (var(--toggle-gap) / 2))",
                }}
              />
            </div>
            <button
              className={styles.toggle}
              type="button"
              data-active={selected === "work"}
              aria-pressed={selected === "work"}
              onClick={() => handleCategoryChange("work")}
            >
              <span className={styles.toggleLabel}>{labels.work}</span>
            </button>
            <button
              className={styles.toggle}
              type="button"
              data-active={selected === "side"}
              aria-pressed={selected === "side"}
              onClick={() => handleCategoryChange("side")}
            >
              <span className={styles.toggleLabel}>{labels.side}</span>
            </button>
          </div>

          <div
            key={selected}
            className={`${styles.panel} ${
              tabRevealState === "animated" ? styles.panelReveal : ""
            }`}
            data-once-reveal={tabRevealState}
            data-testid="projects-tab-panel"
          >
            <ProjectGrid
              projects={filteredProjects}
              revealDirection={tabRevealDirection}
              shouldAnimate={tabRevealState === "animated"}
              onSelect={handleProjectSelect}
            />
          </div>
        </>
      )}
    </section>
  );
}
