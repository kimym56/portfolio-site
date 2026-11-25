import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PROJECTS } from "@/lib/projects";

describe("PROJECTS", () => {
  it("references local project media assets that exist in public", () => {
    const mediaItems = PROJECTS.flatMap((project) => [
      ...(project.media ?? []),
      ...(project.uxPerspective ?? []).flatMap((section) =>
        [section, ...(section.subsections ?? [])].flatMap((note) =>
          note.image ? [note.image] : [],
        ),
      ),
    ]);

    expect(mediaItems.length).toBeGreaterThan(0);

    for (const item of mediaItems) {
      expect(item.src.startsWith("/")).toBe(true);
      expect(fs.existsSync(path.join(process.cwd(), "public", item.src))).toBe(true);

      if ("lightSrc" in item && item.lightSrc) {
        expect(fs.existsSync(path.join(process.cwd(), "public", item.lightSrc))).toBe(true);
      }

      if ("referenceMedia" in item && item.referenceMedia) {
        expect(item.referenceMedia.src.startsWith("/")).toBe(true);
        expect(
          fs.existsSync(path.join(process.cwd(), "public", item.referenceMedia.src)),
        ).toBe(true);
      }
    }
  });
});
