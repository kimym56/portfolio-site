import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectDetail } from "@/components/project-detail";
import { ProjectImageLightbox } from "@/components/project-image-lightbox";
import type { ProjectItem } from "@/lib/projects";

vi.mock("next/image", () => ({
  default: ({
    alt,
    src,
  }: {
    alt: string;
    src: string;
    [key: string]: unknown;
  }) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} src={src} />;
  },
}));

const mockIntersectionObservers: MockIntersectionObserver[] = [];

class MockIntersectionObserver {
  callback: IntersectionObserverCallback;
  elements = new Set<Element>();
  options?: IntersectionObserverInit;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.options = options;
    this.callback = callback;
    mockIntersectionObservers.push(this);
  }

  disconnect = vi.fn(() => {
    this.elements.clear();
  });

  observe = vi.fn((element: Element) => {
    this.elements.add(element);
  });

  takeRecords = vi.fn(() => []);

  trigger(target: Element, intersectionRatio: number, isIntersecting = intersectionRatio > 0) {
    this.callback(
      [
        {
          intersectionRatio,
          isIntersecting,
          target,
        } as IntersectionObserverEntry,
      ],
      this as unknown as IntersectionObserver,
    );
  }

  unobserve = vi.fn((element: Element) => {
    this.elements.delete(element);
  });
}

const projectWithMedia: ProjectItem = {
  id: "sellpath",
  title: "Sellpath",
  role: "Frontend Engineer",
  description: "Frontend work for a sales product.",
  type: "work",
  url: "https://worksine.com/",
  urlLabel: "sellpath.ai",
  urlNote: "Now Worksine; service and UI changed after I left.",
  stack: [{ label: "Next.js", category: "frontend", proficiency: "strong" }],
  media: [
    {
      type: "image",
      src: "/images/projects/sellpath_main.png",
      alt: "Sellpath dashboard screenshot",
      caption: "Sales dashboard",
      width: 1641,
      height: 865,
    },
    {
      type: "video",
      src: "/videos/projects/mimesis_main.webm",
      label: "Mimesis interaction preview",
      caption: "Interaction preview",
    },
    {
      type: "image",
      src: "/images/projects/sellpath_detail2.png",
      alt: "Sellpath chat UI screenshot",
      caption: "Chat UI",
      width: 495,
      height: 846,
    },
  ],
  details: {
    summary: "Sellpath summary",
    whatThisProjectIs: "Sellpath overview",
    whatIFocusedOn: "Sellpath focus",
    implementation: "Sellpath considerations",
    meta: ["Type: Work Project"],
  },
};

const uxPerspectiveFixture = [
  { title: "Attention", body: "Dense customer information needs a clear reading order." },
  { title: "Feedback", body: "Keep the supporting explanation beside the relevant media." },
];

describe("ProjectDetail", () => {
it.each(["left", "right", "none"] as const)(
  "places every project section on the original sheet with %s media",
  (side) => {
    const project: ProjectItem = {
      ...projectWithMedia,
      uxPerspective: uxPerspectiveFixture,
      media: side === "none" ? undefined : projectWithMedia.media,
      mediaStartSide: side === "none" ? undefined : side,
    };
    render(<ProjectDetail project={project} backLabel="Back"
      visitLabel="Visit" onBack={vi.fn()} shouldReduceMotion />);
    const note = screen.getByTestId("project-papers");
    const rows = screen.getAllByTestId("project-detail-row");
    const overview = within(note).getByTestId("project-overview");
    for (const row of rows) expect(overview).toContainElement(row);
    expect(note.closest("figure")).toBeNull();
    expect(note.parentElement).toContainElement(screen.getByText("Sellpath overview"));
    expect(screen.getAllByTestId("project-papers")).toHaveLength(1);
    expect(within(note).getByRole("region", { name: "Design decisions · Sellpath" })).toBeVisible();
    expect(within(note).queryByRole("button", { name: /story/i })).not.toBeInTheDocument();
    const viewToggle = screen.getByRole("button", { name: "Switch to layered view" });
    expect(viewToggle.closest("header")).toBeNull();
    expect(viewToggle).toHaveAttribute("aria-controls", overview.parentElement!.id);
    expect(viewToggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(viewToggle);
    expect(note).toHaveAttribute("data-story-layout", "layered");
    expect(viewToggle).toHaveAccessibleName("Switch to split view");
    expect(viewToggle).toHaveAttribute("aria-pressed", "true");
    expect(note).toHaveAttribute("data-reduced-motion", "true");
    if (side !== "none") {
      expect(within(note).getByTestId("project-overview")).toContainElement(
        screen.getByAltText("Sellpath dashboard screenshot"),
      );
    }
  },
);

it("uses a single project view when no design decisions perspective is authored", () => {
  render(<ProjectDetail project={projectWithMedia} backLabel="Back"
    visitLabel="Visit" onBack={vi.fn()} />);
  expect(screen.queryByTestId("project-papers")).not.toBeInTheDocument();
});

  beforeEach(() => {
    mockIntersectionObservers.length = 0;
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders project images and videos from project media data", () => {
    render(
      <ProjectDetail
        project={projectWithMedia}
        backLabel="Back to work projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    const mediaRegion = screen.getByLabelText("Sellpath project details");
    const mediaRows = screen.getAllByTestId("project-detail-row");
    const screenshot = within(mediaRegion).getByAltText("Sellpath dashboard screenshot");
    const preview = within(mediaRegion).getByLabelText("Mimesis interaction preview");
    const chatUi = within(mediaRegion).getByAltText("Sellpath chat UI screenshot");

    expect(mediaRows).toHaveLength(4);
    expect(mediaRows[0]).toHaveAttribute("data-media-side", "right");
    expect(mediaRows[1]).toHaveAttribute("data-media-side", "left");
    expect(within(mediaRows[0]).getByText("Purpose")).toBeInTheDocument();
    expect(
      within(mediaRows[0]).getByAltText("Sellpath dashboard screenshot"),
    ).toBeInTheDocument();
    expect(within(mediaRows[1]).getByText("My contribution")).toBeInTheDocument();
    expect(
      within(mediaRows[1]).getByLabelText("Mimesis interaction preview"),
    ).toBeInTheDocument();
    expect(mediaRows[2]).toHaveAttribute("data-media-side", "right");
    expect(chatUi.closest("figure")).toHaveAttribute(
      "data-media-orientation",
      "portrait",
    );
    expect(screenshot).toHaveAttribute("src", "/images/projects/sellpath_main.png");
    expect(preview).toHaveAttribute("src", "/videos/projects/mimesis_main.webm");
    expect(chatUi).toHaveAttribute("src", "/images/projects/sellpath_detail2.png");
    expect(preview.tagName).toBe("VIDEO");
    expect(preview).toHaveAttribute("autoplay");
    expect(preview).toHaveAttribute("loop");
    expect((preview as HTMLVideoElement).muted).toBe(true);
    expect(preview).toHaveAttribute("playsinline");
    expect(preview).toHaveAttribute("preload", "auto");
    expect(preview).not.toHaveAttribute("controls");
    expect(within(mediaRegion).getByText("Sales dashboard")).toBeInTheDocument();
    expect(within(mediaRegion).getByText("Interaction preview")).toBeInTheDocument();
    expect(within(mediaRegion).getByText("Chat UI")).toBeInTheDocument();
    expect(screen.queryByText("Summary")).not.toBeInTheDocument();
    const headerTitleRow = screen.getByTestId("project-detail-header-title-row");
    const backButton = screen.getByRole("button", {
      name: "Back to work projects",
    });

    expect(backButton).toBeInTheDocument();
    expect(headerTitleRow).toContainElement(backButton);
    const projectLink = screen.getByRole("link", { name: "Visit project: Sellpath" });
    expect(headerTitleRow).toContainElement(projectLink);
    expect(projectLink).toHaveTextContent("sellpath.ai");
    expect(projectLink).toHaveAttribute("href", "https://worksine.com/");
    expect(projectLink).toHaveAccessibleDescription("* Now Worksine; service and UI changed after I left.");
    expect(within(headerTitleRow).getByText(`* ${projectWithMedia.urlNote!}`)).toBeVisible();
    expect(screen.queryByText("Visit project")).not.toBeInTheDocument();
    expect(within(headerTitleRow).getByRole("heading", { name: "Sellpath" })).toBeInTheDocument();
    expect(within(headerTitleRow).queryByText("Frontend Engineer")).not.toBeInTheDocument();
    expect(screen.getByTestId("project-detail-header-role")).toHaveTextContent(
      "Frontend Engineer",
    );
    expect(screen.queryByTestId("project-detail-header-period")).not.toBeInTheDocument();
  });

  it("renders period beside role in the header without the context string", () => {
    const projectWithMeta: ProjectItem = {
      ...projectWithMedia,
      details: {
        ...projectWithMedia.details,
        meta: [
          "Context: Team product · U.S. sales market",
          "Role: Frontend Engineer",
          "Period: Feb 2024–Jan 2026",
        ],
      },
    };
    const { container } = render(
      <ProjectDetail
        project={projectWithMeta}
        backLabel="Back to work projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    const header = container.querySelector("header")!;
    const roleEl = within(header).getByTestId("project-detail-header-role");
    const periodEl = within(header).getByTestId("project-detail-header-period");

    expect(roleEl).toHaveTextContent("Frontend Engineer");
    expect(periodEl).toHaveTextContent("Feb 2024–Jan 2026");
    expect(roleEl.parentElement).toBe(periodEl.parentElement);
    expect(within(header).queryByText(/Team product/i)).not.toBeInTheDocument();
  });

  it("reveals detail rows as they scroll into view", async () => {
    render(
      <ProjectDetail
        project={projectWithMedia}
        backLabel="Back to work projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    const mediaRows = screen.getAllByTestId("project-detail-row");

    expect(mediaRows[0]).toHaveAttribute("data-row-visibility", "hidden");
    expect(mediaRows[1]).toHaveAttribute("data-row-visibility", "hidden");
    expect(mockIntersectionObservers).toHaveLength(1);

    mockIntersectionObservers[0].trigger(mediaRows[1], 0.7);

    await waitFor(() => {
      expect(mediaRows[0]).toHaveAttribute("data-row-visibility", "hidden");
      expect(mediaRows[1]).toHaveAttribute("data-row-visibility", "visible");
    });
  });

  it("reveals design decisions independently from overview rows", () => {
    render(<ProjectDetail project={{ ...projectWithMedia, uxPerspective: uxPerspectiveFixture }} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const decisions = screen.getByTestId("project-ux-perspective").querySelectorAll("section");
    const overview = screen.getAllByTestId("project-detail-row")[0];
    expect(decisions[0]).toHaveAttribute("data-row-visibility", "hidden");
    expect(decisions[1]).toHaveAttribute("data-row-visibility", "hidden");
    act(() => mockIntersectionObservers[0].trigger(decisions[0], 0.01));
    expect(decisions[0]).toHaveAttribute("data-row-visibility", "visible");
    expect(decisions[1]).toHaveAttribute("data-row-visibility", "hidden");
    expect(overview).toHaveAttribute("data-row-visibility", "hidden");
    act(() => mockIntersectionObservers[0].trigger(decisions[0], 0));
    expect(decisions[0]).toHaveAttribute("data-row-visibility", "visible");
  });

  it("reveals tall rows at their first small intersection", async () => {
    render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const panel = screen.getByTestId("project-detail-panel");
    const row = screen.getAllByTestId("project-detail-row")[0];
    expect(panel).toHaveAttribute("data-row-reveal", "enabled");
    expect(mockIntersectionObservers[0].options).toEqual({ rootMargin: "0px", threshold: 0 });
    act(() => mockIntersectionObservers[0].trigger(row, 0.001));
    await waitFor(() => expect(row).toHaveAttribute("data-row-visibility", "visible"));
    expect(mockIntersectionObservers[0].unobserve).toHaveBeenCalledWith(row);
  });

  it("reveals an intersecting row even at zero ratio", async () => {
    render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const row = screen.getAllByTestId("project-detail-row")[0];
    act(() => mockIntersectionObservers[0].trigger(row, 0.7, false));
    expect(row).toHaveAttribute("data-row-visibility", "hidden");
    act(() => mockIntersectionObservers[0].trigger(row, 0, true));
    await waitFor(() => expect(row).toHaveAttribute("data-row-visibility", "visible"));
  });

  it("leaves the enhancement unarmed without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
  });

  it("leaves content static when observer construction throws", () => {
    vi.stubGlobal("IntersectionObserver", class { constructor() { throw new Error("Observer unavailable"); } });
    expect(() => render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />)).not.toThrow();
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
  });

  it("disconnects and leaves content static when observing a row fails", () => {
    vi.stubGlobal("IntersectionObserver", class extends MockIntersectionObserver {
      observe = vi.fn(() => { throw new Error("Cannot observe row"); });
    });
    expect(() => render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />)).not.toThrow();
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers[0].disconnect).toHaveBeenCalledOnce();
  });

  it("shows every row without observers for reduced motion", () => {
    render(<ProjectDetail shouldReduceMotion project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    expect(mockIntersectionObservers).toHaveLength(0);
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    for (const row of screen.getAllByTestId("project-detail-row")) {
      expect(row).toHaveAttribute("data-row-visibility", "visible");
    }
  });

  it("removes the enhancement marker and disconnects on cleanup", () => {
    const { unmount } = render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const panel = screen.getByTestId("project-detail-panel");
    expect(panel).toHaveAttribute("data-row-reveal", "enabled");
    unmount();
    expect(panel).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers[0].disconnect).toHaveBeenCalledOnce();
  });

  it("does not inherit revealed indexes or stale callbacks across projects", async () => {
    const { rerender } = render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const row = screen.getAllByTestId("project-detail-row")[0];
    const oldObserver = mockIntersectionObservers[0];
    act(() => oldObserver.trigger(row, 0.7));
    await waitFor(() => expect(row).toHaveAttribute("data-row-visibility", "visible"));
    rerender(<ProjectDetail project={{ ...projectWithMedia, id: "another-project" }} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    expect(row).toHaveAttribute("data-row-visibility", "hidden");
    act(() => mockIntersectionObservers[1].trigger(row, 0.7));
    await waitFor(() => expect(row).toHaveAttribute("data-row-visibility", "visible"));
    act(() => oldObserver.trigger(row, 0.7));
    expect(row).toHaveAttribute("data-row-visibility", "visible");
    expect(oldObserver.disconnect).toHaveBeenCalledOnce();
  });

  it("keeps keyboard-revealed rows visible after blur and later observer delivery", async () => {
    render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const row = screen.getAllByTestId("project-detail-row")[0];
    const button = within(row).getByRole("button", { name: /View larger image:/ });
    fireEvent.focusIn(button);
    await waitFor(() => expect(row).toHaveAttribute("data-row-visibility", "visible"));
    expect(row).toHaveAttribute("data-row-focus-revealed", "true");
    fireEvent.focusOut(button);
    act(() => mockIntersectionObservers[0].trigger(row, 0.7));
    expect(row).toHaveAttribute("data-row-focus-revealed", "true");
    expect(row).toHaveAttribute("data-row-visibility", "visible");
  });

  it("preserves revealed indexes when reduced motion is toggled", async () => {
    const props = { project: projectWithMedia, backLabel: "Back", visitLabel: "Visit", onBack: vi.fn() };
    const { rerender } = render(<ProjectDetail {...props} />);
    const rows = screen.getAllByTestId("project-detail-row");
    act(() => mockIntersectionObservers[0].trigger(rows[0], 0.7));
    await waitFor(() => expect(rows[0]).toHaveAttribute("data-row-visibility", "visible"));
    rerender(<ProjectDetail {...props} shouldReduceMotion />);
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    for (const row of rows) expect(row).toHaveAttribute("data-row-visibility", "visible");
    rerender(<ProjectDetail {...props} />);
    expect(rows[0]).toHaveAttribute("data-row-visibility", "visible");
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers).toHaveLength(1);
  });

  it("skips initial media-query reduced motion without rearming the same project", () => {
    const preference = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal("matchMedia", vi.fn(() => preference));
    const props = { project: projectWithMedia, backLabel: "Back", visitLabel: "Visit", onBack: vi.fn() };
    const { rerender } = render(<ProjectDetail {...props} />);
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers).toHaveLength(0);
    preference.matches = false;
    rerender(<ProjectDetail {...props} shouldReduceMotion />);
    rerender(<ProjectDetail {...props} />);
    expect(screen.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers).toHaveLength(0);
    rerender(<ProjectDetail {...props} project={{ ...projectWithMedia, id: "fresh-project" }} />);
    expect(screen.getByTestId("project-detail-panel")).toHaveAttribute("data-row-reveal", "enabled");
    expect(mockIntersectionObservers).toHaveLength(1);
  });

  it("disarms row enhancement immediately for runtime reduced motion", () => {
    let onChange: ((event: MediaQueryListEvent) => void) | undefined;
    const preference = {
      matches: false,
      addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => { onChange = listener; }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", vi.fn(() => preference));
    const props = { project: projectWithMedia, backLabel: "Back", visitLabel: "Visit", onBack: vi.fn() };
    const { rerender } = render(<ProjectDetail {...props} />);
    const panel = screen.getByTestId("project-detail-panel");
    expect(panel).toHaveAttribute("data-row-reveal", "enabled");
    act(() => onChange?.({ matches: true } as MediaQueryListEvent));
    expect(panel).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers[0].disconnect).toHaveBeenCalledOnce();
    expect(preference.removeEventListener).toHaveBeenCalledWith("change", onChange);
    rerender(<ProjectDetail {...props} shouldReduceMotion />);
    rerender(<ProjectDetail {...props} />);
    expect(panel).not.toHaveAttribute("data-row-reveal");
    expect(mockIntersectionObservers).toHaveLength(1);
  });

  it("uses the shared page stagger sequence only for first-open detail entry", () => {
    const { rerender } = render(
      <ProjectDetail
        animateOnFirstOpen
        project={projectWithMedia}
        backLabel="Back to work projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByTestId("project-detail-header-title-row")).toHaveClass(
      "page-stagger",
      "page-stagger-0",
    );
    expect(screen.getByTestId("project-detail-header-role")).toHaveClass(
      "page-stagger",
      "page-stagger-1",
    );
    expect(screen.getByText("Sellpath summary")).toHaveClass(
      "page-stagger",
      "page-stagger-2",
    );
    expect(screen.getByLabelText("Sellpath project details")).toHaveClass(
      "page-stagger",
      "page-stagger-3",
    );

    rerender(
      <ProjectDetail
        project={projectWithMedia}
        backLabel="Back to work projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByTestId("project-detail-header-title-row")).not.toHaveClass(
      "page-stagger",
    );
    expect(screen.getByTestId("project-detail-header-role")).not.toHaveClass(
      "page-stagger",
    );
    expect(screen.getByText("Sellpath summary")).not.toHaveClass("page-stagger");
    expect(screen.getByLabelText("Sellpath project details")).not.toHaveClass(
      "page-stagger",
    );
  });

  it("opens a larger overlay when a standalone image is clicked", async () => {
    const user = userEvent.setup();

    render(
      <ProjectDetail
        project={projectWithMedia}
        backLabel="Back to work projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "View larger image: Sellpath dashboard screenshot",
      }),
    );

    const dialog = screen.getByRole("dialog", { name: "Expanded project image" });
    const closeButton = within(dialog).getByRole("button", {
      name: "Close image preview",
    });

    expect(dialog).toBeInTheDocument();
    expect(dialog.parentElement).toBe(document.body);
    expect(closeButton).toHaveFocus();
    expect(within(dialog).getByAltText("Sellpath dashboard screenshot")).toHaveAttribute(
      "src",
      "/images/projects/sellpath_main.png",
    );
    expect(within(dialog).queryByText("Sales dashboard")).not.toBeInTheDocument();

    await user.tab();

    expect(closeButton).toHaveFocus();

    await user.click(dialog);

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Expanded project image" })).not.toBeInTheDocument());
  });

  it.each(["Close", "Escape"])("restores trigger focus and previous scroll overflow after %s dismissal", async (dismissal) => {
    const user = userEvent.setup();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "scroll";
    try {
      render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
      const trigger = screen.getByRole("button", { name: "View larger image: Sellpath dashboard screenshot" });
      await user.click(trigger);
      expect(document.body.style.overflow).toBe("hidden");
      if (dismissal === "Close") {
        await user.click(screen.getByRole("button", { name: "Close image preview" }));
      } else {
        await user.keyboard("{Escape}");
      }
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Expanded project image" })).not.toBeInTheDocument());
      expect(trigger).toHaveFocus();
      expect(document.body.style.overflow).toBe("scroll");
    } finally {
      document.body.style.overflow = previousOverflow;
    }
  });

  it("keeps focus and scroll locked until dismissal finishes without extending it on repeated requests", async () => {
    const user = userEvent.setup();
    render(<ProjectDetail project={projectWithMedia} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: "View larger image: Sellpath dashboard screenshot" });
    await user.click(trigger);
    const close = screen.getByRole("button", { name: "Close image preview" });
    vi.useFakeTimers();
    fireEvent.click(close);
    expect(screen.getByRole("dialog", { name: "Expanded project image" })).toHaveAttribute("data-closing", "true");
    expect(document.body.style.overflow).toBe("hidden");
    expect(close).toHaveFocus();
    expect(fireEvent.keyDown(window, { key: "Tab" })).toBe(false);
    expect(close).toHaveFocus();
    act(() => vi.advanceTimersByTime(100));
    fireEvent.click(close);
    fireEvent.keyDown(window, { key: "Escape" });
    act(() => vi.advanceTimersByTime(79));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("cancels pending dismissal when the lightbox is externally unmounted", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const { unmount } = render(<ProjectImageLightbox
      image={{ type: "image", src: "/preview.png", alt: "Project preview", caption: "Preview", width: 800, height: 600 }}
      shouldReduceMotion={false} onClose={onClose}
    />);
    fireEvent.click(screen.getByRole("button", { name: "Close image preview" }));
    unmount();
    act(() => vi.advanceTimersByTime(180));
    expect(onClose).not.toHaveBeenCalled();
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("preserves modal focus and scroll locking when reduced motion changes while open", () => {
    const onClose = vi.fn();
    const props = {
      image: { type: "image" as const, src: "/preview.png", alt: "Project preview", caption: "Preview", width: 800, height: 600 },
      onClose,
    };
    const { rerender } = render(<ProjectImageLightbox {...props} shouldReduceMotion={false} />);
    const close = screen.getByRole("button", { name: "Close image preview" });
    rerender(<ProjectImageLightbox {...props} shouldReduceMotion />);
    expect(close).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledExactlyOnceWith();
  });

  it("renders custom project detail sections with a left-starting media rhythm", async () => {
    render(
      <ProjectDetail
        project={{
          ...projectWithMedia,
          id: "mimesis",
          title: "Mimesis",
          mediaStartSide: "left",
          media: [
            {
              type: "video",
              src: "/videos/projects/mimesis_page_curl_mimesis.mp4",
              label: "My Mimesis iOS Page Curl implementation preview",
              caption: "iOS Page Curl Effect",
              width: 548,
              height: 548,
              referenceMedia: {
                type: "video",
                src: "/videos/projects/mimesis_page_curl_original.mp4",
                ariaLabel: "Original iOS Page Curl reference preview",
                label: "Original",
                width: 548,
                height: 548,
              },
            },
            {
              type: "video",
              src: "/videos/projects/mimesis_wiper_typography_mimesis.mp4",
              label: "My Mimesis Wiper Typography implementation preview",
              caption: "Wiper Typography",
              width: 548,
              height: 548,
              referenceMedia: {
                type: "video",
                src: "/videos/projects/mimesis_wiper_typography_original.mp4",
                ariaLabel: "Original Wiper Typography reference preview",
                label: "Original",
                width: 548,
                height: 548,
              },
            },
            {
              type: "video",
              src: "/videos/projects/mimesis_black_white_circle_mimesis.mp4",
              label: "My Mimesis Black & White Circle implementation preview",
              caption: "Black & White Circle",
              width: 548,
              height: 548,
              referenceMedia: {
                type: "video",
                src: "/videos/projects/mimesis_black_white_circle_original.mp4",
                ariaLabel: "Original Black & White Circle reference preview",
                label: "Original",
                width: 548,
                height: 548,
              },
            },
          ],
          detailSections: [
            {
              id: "page-curl",
              title: "iOS Page Curl Effect",
              body: "I built four browser interaction studies from original references.",
              reference: "Page Curl inspiration from the iOS reference.",
              implementation:
                "My Mimesis implementation rebuilds the drag interaction in R3F.",
            },
            {
              id: "wiper-typography",
              title: "Wiper Typography",
              reference: "FFF typography reference by Jongmin Kim.",
              implementation:
                "My Mimesis implementation adds the Tesla driver-view scene.",
            },
            {
              id: "black-white-circle",
              title: "Black & White Circle",
              reference: "Original audio-driven particle reference.",
              implementation:
                "My Mimesis implementation analyzes browser audio output.",
            },
          ],
        }}
        backLabel="Back to side projects"
        visitLabel="Visit project"
        onBack={vi.fn()}
      />,
    );

    const mediaRows = screen.getAllByTestId("project-detail-row");
    const comparisonFigures = mediaRows.map((row) => within(row).getByRole("figure"));

    for (const figure of comparisonFigures) {
      expect(figure.querySelectorAll("video")).toHaveLength(2);
      for (const role of ["original", "mimesis"]) {
        const pane = figure.querySelector(`[data-media-role="${role}"]`)!;
        const visual = pane.querySelector(":scope > div")!;
        expect(pane.children).toHaveLength(2);
        expect(visual.className).toContain("mediaComparisonVisual");
        expect(visual).not.toHaveAttribute("aria-hidden");
        expect(visual).not.toHaveAttribute("role");
        expect(visual.querySelectorAll("video")).toHaveLength(1);
        expect(pane.querySelectorAll(":scope > span")).toHaveLength(1);
      }
    }

    expect(mediaRows).toHaveLength(3);
    expect(mediaRows[0]).toHaveAttribute("data-media-side", "left");
    expect(mediaRows[1]).toHaveAttribute("data-media-side", "right");
    expect(mediaRows[2]).toHaveAttribute("data-media-side", "left");
    expect(
      screen.getByRole("heading", { name: "iOS Page Curl Effect" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Wiper Typography" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Black & White Circle" }),
    ).toBeInTheDocument();
    expect(screen.getByText("I built four browser interaction studies from original references.")).toBeVisible();
    expect(screen.getAllByText("Original reference")).toHaveLength(3);
    expect(screen.getAllByText("My Mimesis implementation")).toHaveLength(3);
    expect(
      screen.getByText("My Mimesis implementation rebuilds the drag interaction in R3F."),
    ).toBeInTheDocument();
    const originalPreview = within(mediaRows[0])
      .getAllByLabelText("Original iOS Page Curl reference preview")
      .find((element) => element.tagName === "VIDEO");
    const mimesisPreview = within(mediaRows[0]).getByLabelText(
      "My Mimesis iOS Page Curl implementation preview",
    );

    expect(originalPreview).toBeDefined();
    const originalPreviewElement = originalPreview as HTMLVideoElement;

    expect(originalPreviewElement).toHaveAttribute(
      "src",
      "/videos/projects/mimesis_page_curl_original.mp4",
    );
    expect(mimesisPreview).toHaveAttribute(
      "src",
      "/videos/projects/mimesis_page_curl_mimesis.mp4",
    );
    expect(originalPreviewElement.closest("[data-media-role]")).toHaveAttribute(
      "data-media-role",
      "original",
    );
    expect(mimesisPreview.closest("[data-media-role]")).toHaveAttribute(
      "data-media-role",
      "mimesis",
    );
    expect(originalPreviewElement.tagName).toBe("VIDEO");
    expect(mimesisPreview.tagName).toBe("VIDEO");
    expect(within(mediaRows[0]).getByText("Original")).toBeInTheDocument();
    expect(within(mediaRows[0]).getByText("My Mimesis")).toBeInTheDocument();
    expect(mediaRows[0].querySelector("[data-media-role='original']")).not.toHaveAttribute(
      "tabindex",
    );
    expect(mediaRows[0].querySelector("[data-media-role='mimesis']")).not.toHaveAttribute(
      "tabindex",
    );
    expect(
      within(mediaRows[0]).getByRole("figure"),
    ).toHaveAttribute("data-media-comparison", "true");
    expect(comparisonFigures[0]).toHaveAttribute("data-playback-state", "idle");
    expect(comparisonFigures[1]).toHaveAttribute("data-playback-state", "idle");
    expect(comparisonFigures[2]).toHaveAttribute("data-playback-state", "idle");
    expect(mockIntersectionObservers).toHaveLength(2);

    mockIntersectionObservers[1].trigger(comparisonFigures[1], 0.8);

    await waitFor(() => {
      expect(comparisonFigures[0]).toHaveAttribute("data-playback-state", "idle");
      expect(comparisonFigures[1]).toHaveAttribute("data-playback-state", "active");
      expect(comparisonFigures[2]).toHaveAttribute("data-playback-state", "idle");
    });

    const secondRowVideoElements = comparisonFigures[1].querySelectorAll("video");
    const firstRowVideoElements = comparisonFigures[0].querySelectorAll("video");

    expect(secondRowVideoElements).toHaveLength(2);
    expect(firstRowVideoElements).toHaveLength(2);
    expect(secondRowVideoElements[0]).toHaveAttribute("preload", "auto");
    expect(secondRowVideoElements[1]).toHaveAttribute("preload", "auto");
    expect(firstRowVideoElements[0]).toHaveAttribute("preload", "metadata");
    expect(firstRowVideoElements[1]).toHaveAttribute("preload", "metadata");
    expect(
      screen.queryByRole("link", { name: /Open My Mimesis/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Purpose")).not.toBeInTheDocument();
  });

  it("renders image comparisons once inside the same passive visual wrappers", () => {
    const project: ProjectItem = {
      ...projectWithMedia,
      media: [{
        type: "image", src: "/images/projects/mimesis.png", alt: "Mimesis image", caption: "Comparison", width: 800, height: 600,
        referenceMedia: { type: "image", src: "/images/projects/original.png", alt: "Original image", label: "Original", width: 800, height: 600 },
      }],
    };
    const { container } = render(<ProjectDetail project={project} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);
    for (const [role, alt, src] of [["original", "Original image", "/images/projects/original.png"], ["mimesis", "Mimesis image", "/images/projects/mimesis.png"]]) {
      const pane = container.querySelector(`[data-media-role="${role}"]`)!;
      const visual = pane.querySelector(":scope > div")!;
      expect(visual.className).toContain("mediaComparisonVisual");
      expect(visual.querySelectorAll("img")).toHaveLength(1);
      expect(within(visual as HTMLElement).getByAltText(alt)).toHaveAttribute("src", src);
      expect(pane.querySelectorAll(":scope > span")).toHaveLength(1);
      expect(pane).not.toHaveAttribute("tabindex");
    }
    expect(container.querySelectorAll("video")).toHaveLength(0);
  });

  it("renders reference links as the image caption instead of repeating the image description", () => {
    const project: ProjectItem = {
      ...projectWithMedia,
      media: projectWithMedia.media?.slice(0, 1),
      detailSections: [
        {
          id: "home",
          title: "Home & Interactive Intro",
          body: "Interactive copy runs inside the intro sentence.",
          referenceLinks: [
            { label: "Rauno Freiberg", url: "https://x.com/raunofreiberg/status/1826969932099104959" },
            { label: "Bendd", url: "https://www.bendd.me/" },
            { label: "James Chugh", url: "https://www.jameschugh.com/journey" },
          ],
        },
      ],
    };

    render(<ProjectDetail project={project} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} />);

    expect(screen.queryByText("Original reference")).not.toBeInTheDocument();

    const firstLink = screen.getByRole("link", { name: "Rauno Freiberg" });
    expect(firstLink).toHaveAttribute(
      "href",
      "https://x.com/raunofreiberg/status/1826969932099104959",
    );
    expect(firstLink.closest("figcaption")?.textContent).toBe(
      "Inspired by Rauno Freiberg, Bendd, and James Chugh.",
    );
    expect(screen.queryByText("Sales dashboard")).not.toBeInTheDocument();
  });

  it("renders an icon-only dev toggle with a note below the Website summary", async () => {
    vi.stubEnv("NODE_ENV", "production");
    document.documentElement.dataset.devFeatures = "hidden";
    const storage = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    });
    const user = userEvent.setup();

    const { rerender } = render(
      <ProjectDetail
        project={{
          ...projectWithMedia,
          id: "website",
          title: "Website",
          uxPerspective: uxPerspectiveFixture,
        }}
        backLabel="Back"
        visitLabel="Visit"
        onBack={vi.fn()}
      />,
    );

    const summary = screen.getByText("Sellpath summary");
    const summaryParagraph = summary.closest("p")!;
    const buttons = screen.getAllByRole("button", { name: "Toggle dev features" });
    expect(buttons).toHaveLength(1);
    const button = buttons[0];
    const invitation = summaryParagraph.nextElementSibling;
    expect(invitation).toContainElement(button);
    expect(button.textContent).toBe("");
    expect(button.nextElementSibling).toHaveTextContent("Try the dev features");
    expect(button).toHaveAttribute("aria-pressed", "false");

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.dataset.devFeatures).toBe("visible");
    expect(window.localStorage.getItem("site_dev_features")).toBe("visible");

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement.dataset.devFeatures).toBe("hidden");
    expect(window.localStorage.getItem("site_dev_features")).toBe("hidden");

    rerender(
      <ProjectDetail
        project={projectWithMedia}
        backLabel="Back"
        visitLabel="Visit"
        onBack={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "Toggle dev features" })).not.toBeInTheDocument();
    expect(screen.queryByText("Try the dev features")).not.toBeInTheDocument();
    delete document.documentElement.dataset.devFeatures;
    vi.unstubAllEnvs();
  });
});
