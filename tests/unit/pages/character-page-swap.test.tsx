import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import { AboutPageContent } from "@/components/about-page-content";
import packed from "@/public/frames/character-tracking-packed/manifest.json";

describe("page visual swap", () => {
  it("puts the character and its asset preloads on Home", () => {
    const html = renderToString(<HomePage />);
    expect(html).toMatch(/class="[^"]*home-character/);
    expect(html).toContain(packed.base.src);
    for (const atlas of packed.atlases) expect(html).toContain(atlas.src);
    expect(html).not.toContain('data-image-state=');
  });
  it("puts chapter portraits on About without character preloads", () => {
    const html = renderToString(<AboutPageContent />);
    expect(html).toContain('data-image-state="active"');
    expect(html).not.toContain(packed.base.src);
    for (const atlas of packed.atlases) expect(html).not.toContain(atlas.src);
    expect(html).not.toContain('<canvas');
  });
});
