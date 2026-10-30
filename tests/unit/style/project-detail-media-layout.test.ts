import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function readCss(relativePath: string) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

function readProjectDetailCss() {
  return readCss("components/project-detail.module.css");
}

describe("project detail media layout", () => {
  it("uses equal 50/50 desktop columns for alternating media rows", () => {
    const cssContent = readProjectDetailCss();
    const equalColumns = /grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\);/;

    expect(cssContent).toMatch(
      /\.detailRowWithMedia\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\);/,
    );
    expect(cssContent).toMatch(
      /\.detailRowWithMedia\[data-media-side="left"\]\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\);/,
    );
    expect(cssContent.match(new RegExp(equalColumns, "g"))).toHaveLength(2);
  });

  it("caps portrait media inside the 50/50 media column", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).toMatch(
      /\.mediaCard\[data-media-orientation="portrait"\]\s*\{[\s\S]*?justify-self:\s*center;/,
    );
    expect(cssContent).toMatch(
      /\.mediaCard\[data-media-orientation="portrait"\]\s*\{[\s\S]*?width:\s*min\(100%,\s*26rem\);/,
    );
    expect(cssContent).toMatch(
      /\.detailRowWithMedia\[data-media-side="right"\]\s*\.mediaCard\[data-media-orientation="portrait"\]\s*\{[\s\S]*?justify-self:\s*start;/,
    );
    expect(cssContent).toMatch(
      /\.detailRowWithMedia\[data-media-side="left"\]\s*\.mediaCard\[data-media-orientation="portrait"\]\s*\{[\s\S]*?justify-self:\s*end;/,
    );
  });

  it("keeps pointer halves fixed while revealing a full canvas with clip-path", () => {
    const cssContent = readProjectDetailCss();
    expect(cssContent).toMatch(/\.mediaComparisonFrame\s*\{[^}]*display:\s*flex;[^}]*overflow:\s*hidden;[^}]*width:\s*100%;/);
    expect(cssContent).toMatch(/\.mediaComparisonPane\s*\{[^}]*flex:\s*0 0 50%;/);
    expect(cssContent).toMatch(/\.mediaComparisonVisual\s*\{[^}]*background:\s*var\(--surface\);[^}]*pointer-events:\s*none;/);
    expect(cssContent).toContain("@supports (clip-path: inset(0 50% 0 0)) and selector(:has(*))");
    expect(cssContent).toMatch(/\.mediaComparisonVisual\s*\{[^}]*position:\s*absolute;[^}]*width:\s*200%;/);
    for (const mask of ["inset(0 50% 0 0)", "inset(0 0 0 0)", "inset(0 100% 0 0)"]) {
      expect(cssContent).toContain(`clip-path: ${mask};`);
    }
    expect(cssContent).toContain('@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
    expect(cssContent).toContain('transition: clip-path 300ms cubic-bezier(0.645, 0.045, 0.355, 1);');
    expect(cssContent).toMatch(/@media \(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.mediaComparisonVisual\s*\{[^}]*transition:\s*none;/);
    expect(cssContent).toMatch(/\.mediaComparisonPane\[data-media-role="mimesis"\] \.mediaComparisonLabel\s*\{[^}]*left:\s*auto;[^}]*right:\s*0.5rem;/);
    expect(cssContent).not.toMatch(/transition:\s*flex|flex-basis:|flex-grow:/);
  });

  it("fills both comparison halves with media content", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).toMatch(
      /\.mediaComparisonImage,\s*\n\.mediaComparisonVideo\s*\{[\s\S]*?height:\s*100%;[\s\S]*?object-fit:\s*cover;[\s\S]*?width:\s*100%;/,
    );
  });

  it("uses a bounded centered modal panel for expanded images instead of viewport-height sizing", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).toMatch(
      /\.lightbox\s*\{[\s\S]*?overscroll-behavior:\s*contain;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxContent\s*\{[\s\S]*?background:\s*transparent;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxContent\s*\{[\s\S]*?position:\s*relative;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxContent\s*\{[\s\S]*?padding:\s*0;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxContent\s*\{[\s\S]*?max-width:\s*min\(90vw,\s*76rem\);/,
    );
    expect(cssContent).toMatch(
      /\.lightboxImage\s*\{[\s\S]*?max-height:\s*min\(78vh,\s*46rem\);/,
    );
    expect(cssContent).toMatch(
      /\.lightboxCloseButton\s*\{[\s\S]*?position:\s*absolute;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxCloseButton\s*\{[\s\S]*?top:\s*0\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxCloseButton\s*\{[\s\S]*?right:\s*0\.5rem;/,
    );
    expect(cssContent).not.toMatch(/max-height:\s*min\(82vh,\s*820px\);/);
  });

  it("gives portrait lightbox images their own larger sizing rule", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).toMatch(
      /\.lightboxImagePortrait\s*\{[\s\S]*?max-height:\s*min\(86vh,\s*56rem\);/,
    );
    expect(cssContent).toMatch(
      /\.lightboxImagePortrait\s*\{[\s\S]*?max-width:\s*min\(90vw,\s*42rem\);/,
    );
  });

  it("stacks the detail header earlier to avoid cramped tablet layouts", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).toMatch(
      /@media \(max-width:\s*860px\)\s*\{[\s\S]*?\.headerTop\s*\{[\s\S]*?flex-direction:\s*column;/,
    );
    expect(cssContent).toMatch(
      /@media \(max-width:\s*860px\)\s*\{[\s\S]*?\.visitLink\s*\{[\s\S]*?white-space:\s*normal;/,
    );
  });

  it("keeps the back control inline with the project title in the replacement header slot", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).not.toMatch(/\.headerCopy\s*\{[^}]*position:\s*relative;/);
    expect(cssContent).not.toMatch(/\.backButton\s*\{[^}]*position:\s*absolute;/);
    expect(cssContent).toMatch(/\.headerTitleRow\s*\{[\s\S]*?gap:\s*1\.5rem;/);
  });

  it("hides the shared projects page intro when the projects view switches into detail mode", () => {
    const filterCss = readCss("components/project-filter.module.css");
    const globalsCss = readCss("app/globals.css");

    expect(filterCss).toMatch(
      /\.section\[data-view="detail"\]\s*\{[\s\S]*?margin-top:\s*0;/,
    );
    expect(globalsCss).toMatch(
      /\.projects-card:has\(\[data-view="detail"\]\)\s+\.page-title,\s*\n\.projects-card:has\(\[data-view="detail"\]\)\s+\.page-subtitle\s*\{[\s\S]*?display:\s*none;/,
    );
  });

  it("uses the shared rem-based spacing rhythm across the detail view", () => {
    const cssContent = readProjectDetailCss();

    expect(cssContent).toMatch(
      /\.panel\s*\{[\s\S]*?gap:\s*1\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.panel\s*\{[\s\S]*?margin-top:\s*0;/,
    );
    expect(cssContent).toMatch(
      /\.header\s*\{[\s\S]*?gap:\s*1\.5rem;[\s\S]*?padding-bottom:\s*1\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.summaryBlock\s*\{[\s\S]*?margin-top:\s*0;/,
    );
    expect(cssContent).toMatch(
      /\.detailRow\s*\{[\s\S]*?padding-block:\s*1\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.mediaCard\s*\{[\s\S]*?gap:\s*1\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.sectionBlocks\s*\{[\s\S]*?gap:\s*1\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxCloseButton\s*\{[\s\S]*?top:\s*0\.5rem;/,
    );
    expect(cssContent).toMatch(
      /\.lightboxCloseButton\s*\{[\s\S]*?right:\s*0\.5rem;/,
    );
  });
});
