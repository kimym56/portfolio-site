import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function readFile(relativePath: string) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

function getBlock(cssContent: string, pattern: RegExp) {
  const match = cssContent.match(pattern);

  expect(match).not.toBeNull();

  return match?.[0] ?? "";
}

describe("project motion consistency", () => {
  it("aligns project panel reveals with the shared page stagger motion", () => {
    const globalsCss = readFile("app/globals.css");
    const filterCss = readFile("components/project-filter.module.css");
    const detailCss = readFile("components/project-detail.module.css");
    const gridCss = readFile("components/project-grid.module.css");

    expect(globalsCss).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{[\s\S]*\.page-stagger\s*\{[\s\S]*animation:\s*0\.6s\s+ease\s+both\s+pageStaggerEnter;/,
    );

    expect(filterCss).toMatch(/\.panelReveal\s*\{[\s\S]*animation:\s*projectOnceReveal\s+600ms\s+ease\s+both;/);
    expect(detailCss).not.toMatch(/\.panelReveal\s*\{/);
    expect(detailCss).not.toMatch(/@keyframes\s+projectDetailReveal\s*\{/);
    expect(gridCss).toMatch(/\.cardReveal\s*\{[\s\S]*animation-duration:\s*600ms;/);
    expect(gridCss).toMatch(/\.cardReveal\s*\{[\s\S]*animation-timing-function:\s*ease;/);

    const filterReveal = getBlock(
      filterCss,
      /@keyframes projectOnceReveal\s*\{[\s\S]*?\n\}/,
    );

    expect(filterReveal).toMatch(/transform:\s*translateY\((?:10px|0\.625rem)\);/);
    expect(filterReveal).not.toMatch(/filter:/);
  });

  it("defines scroll-triggered stagger reveals for project detail rows", () => {
    const detailCss = readFile("components/project-detail.module.css");

    expect(detailCss).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{[\s\S]*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-visibility="hidden"\]\s+\.detailCopy,\s*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-visibility="hidden"\]\s+\.mediaCard\s*\{[\s\S]*opacity:\s*0;[\s\S]*transform:\s*translateY\((?:10px|0\.625rem)\);/,
    );
    expect(detailCss).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{[\s\S]*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-visibility="visible"\]\s+\.detailCopy,\s*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-visibility="visible"\]\s+\.mediaCard\s*\{[\s\S]*animation:\s*projectDetailRowReveal\s+600ms\s+ease\s+both;/,
    );
    expect(detailCss).toMatch(
      /\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-visibility="visible"\]\s+\.mediaCard\s*\{[\s\S]*animation-delay:\s*120ms;/,
    );
    expect(detailCss).toMatch(
      /\.panel\[data-row-reveal="enabled"\]\s+\.detailRow:focus-within\s+\.detailCopy,\s*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow:focus-within\s+\.mediaCard,\s*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-focus-revealed="true"\]\s+\.detailCopy,\s*\.panel\[data-row-reveal="enabled"\]\s+\.detailRow\[data-row-focus-revealed="true"\]\s+\.mediaCard\s*\{[^}]*animation:\s*none;[^}]*opacity:\s*1;[^}]*transform:\s*none;/,
    );
    expect(detailCss).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\.detailRow\s+\.detailCopy,\s*\.detailRow\s+\.mediaCard\s*\{[\s\S]*animation:\s*none;[\s\S]*opacity:\s*1;[\s\S]*transform:\s*none;/,
    );
    expect(detailCss).toMatch(
      /@keyframes\s+projectDetailRowReveal\s*\{[\s\S]*opacity:\s*0;[\s\S]*transform:\s*translateY\((?:10px|0\.625rem)\);[\s\S]*opacity:\s*1;[\s\S]*transform:\s*none;/,
    );
  });
});
