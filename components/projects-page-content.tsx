import { ArrowUpRight } from "lucide-react";
import { Suspense } from "react";
import { ProjectFilter } from "@/components/project-filter";
import { PROJECTS } from "@/lib/projects";
import { SITE_COPY } from "@/lib/site-copy";

const PORTFOLIO_SLIDES_URL = "https://ymkim-slides.vercel.app";

export function ProjectsPageContent() {
  return (
    <main className="page">
      <section className="projects-card layout-frame">
        <h1 className="page-title page-stagger page-stagger-0">
          {SITE_COPY.projects.title}
        </h1>
        <p className="page-subtitle page-stagger page-stagger-1">
          {SITE_COPY.projects.subtitle}
        </p>

        <a
          className="projects-slide-link page-stagger page-stagger-1"
          href={PORTFOLIO_SLIDES_URL}
          target="_blank"
          rel="noreferrer"
        >
          <span>{SITE_COPY.projects.slidesLabel}</span>
          <ArrowUpRight
            className="projects-slide-arrow"
            size="1rem"
            strokeWidth={2}
            aria-hidden="true"
          />
        </a>

        <div className="page-reveal-body page-stagger page-stagger-2">
          <Suspense fallback={<p role="status" className="page-subtitle">Loading projects…</p>}>
            <ProjectFilter
              projects={PROJECTS}
              labels={{
                work: SITE_COPY.projects.workToggle,
                side: SITE_COPY.projects.sideToggle,
                visit: SITE_COPY.projects.visitLabel,
              }}
            />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
