import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectPapers } from "@/components/project-papers";

const perspective = [
  { title: "Attention during conversation", body: "Keep customer context beside the active conversation." },
  { title: "Feedback", body: "Make live updates visible without interrupting the task." },
];

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value); },
  });
});

afterEach(() => {
  delete document.documentElement.dataset.devFeatures;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function papers(split = false) {
  return (
    <ProjectPapers projectTitle="Sellpath" perspective={perspective} split={split} onImagePreview={() => {}}>
      <section><h3>Project overview</h3><p>The project scope and implementation.</p></section>
    </ProjectPapers>
  );
}

describe("ProjectPapers", () => {
  it("keeps a second design note in its paired overview row and opens its image", () => {
    const image = { src: "/images/projects/website-home-tracking-drawing-dark.svg", alt: "Live frame map", caption: "Cursor target and displayed frame", width: 850, height: 650 };
    const onImagePreview = vi.fn();
    render(
      <ProjectPapers projectTitle="Website" split perspective={[{
        title: "Closing the loop", body: "Revise the source prompt.",
        subsections: [{ title: "Checking the frames", body: "Inspect the live map.", image }],
      }]} onImagePreview={onImagePreview}>
        <section>Home</section>
      </ProjectPapers>,
    );
    const home = screen.getByRole("region", { name: "Closing the loop" });
    expect(within(home).getByRole("heading", { name: "Checking the frames" })).toBeVisible();
    expect(within(home).getByText("Inspect the live map.")).toBeVisible();
    expect(document.querySelectorAll("[data-perspective-index]")).toHaveLength(1);
    fireEvent.click(within(home).getByRole("button", { name: "View larger image: Live frame map" }));
    expect(onImagePreview).toHaveBeenCalledWith(image);
  });

  it("automatically shows all content in front when already stacked, without click guides", () => {
    render(papers());
    const note = screen.getByTestId("project-papers");
    expect(note).toHaveAttribute("data-front-sheet", "overview");
    for (const section of perspective) {
      const content = screen.getByRole("region", { name: section.title });
      expect(content).toHaveAttribute("data-content-front", "true");
      expect(content).not.toHaveAttribute("tabindex");
      expect(content).not.toHaveAttribute("aria-description");
    }
    expect(screen.queryByTestId("paper-reading-guide")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bring.*content.*front/i })).not.toBeInTheDocument();
  });

  it("keeps content on its original sheet when spread out and resets each cycle", () => {
    const { rerender } = render(papers());
    for (let cycle = 0; cycle < 2; cycle++) {
      rerender(papers(true));
      fireEvent.click(screen.getByText(perspective[0].body));
      for (const section of perspective) expect(screen.getByTestId("project-ux-perspective")).toContainElement(screen.getByText(section.body));
      expect(screen.getByTestId("project-overview").querySelector('[data-perspective-index]')).toBeNull();
      rerender(papers());
      for (const section of perspective) expect(screen.getByText(section.body).closest("section")).toHaveAttribute("data-content-front", "true");
    }
  });

  it("keeps project content and design decisions visible without changing their titles", () => {
    render(papers(true));
    const overview = screen.getByRole("region", { name: "Sellpath project details" });
    const ux = screen.getByRole("region", { name: "Design decisions · Sellpath" });
    expect(within(overview).getByText("The project scope and implementation.")).toBeVisible();
    for (const section of perspective) {
      expect(within(ux).getByRole("heading", { name: section.title })).toBeVisible();
      expect(within(ux).getByText(section.body)).toBeVisible();
    }
  });
});
