import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("hero motion direction", () => {
  it("backs the portrait media frame with a solid surface color", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "components", "hero-split.module.css"),
      "utf8",
    );

    expect(source).toMatch(/background:\s*var\(--surface\)/);
  });
});
