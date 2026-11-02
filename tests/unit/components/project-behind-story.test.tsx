import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProjectBehindStory } from "@/components/project-behind-story";

const story = {
  titles: { constraint: "The challenge", decision: "The approach", reflection: "The takeaway" },
  teaser: "The decision behind the interface.",
  constraint: "Customer information arrives during a live conversation.",
  decision: "Keep the customer context beside the conversation.",
  reflection: "Context should support the active conversation.",
};

function storyView(split = false) {
  return (
    <ProjectBehindStory projectTitle="Sellpath" story={story} split={split}>
      <h3>Project overview</h3>
      <p>The original project description.</p>
    </ProjectBehindStory>
  );
}

function renderStory() {
  return render(storyView());
}

describe("ProjectBehindStory", () => {
  it("starts with a clickable mosaic and a reveal control", () => {
    renderStory();
    for (const title of Object.values(story.titles)) {
      expect(screen.queryByRole("heading", { name: title })).not.toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Reveal Behind story from mosaic" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reveal story" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("project-behind-story-body")).not.toBeVisible();
    expect(screen.getByText("The original project description.")).toBeVisible();
  });

  it("reveals the mosaic and keeps focus on the persistent reveal control", async () => {
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Reveal Behind story from mosaic" }));
    expect(screen.getByText(story.constraint)).toBeVisible();
    for (const title of Object.values(story.titles)) {
      expect(screen.getByRole("heading", { name: title })).toBeVisible();
    }
    const hide = screen.getByRole("button", { name: "Hide story" });
    expect(hide).toHaveFocus();
    expect(screen.queryByText("Behind story")).not.toBeInTheDocument();
    expect(hide).toHaveAttribute("aria-expanded", "true");
    await user.click(hide);
    expect(screen.getByRole("button", { name: "Reveal Behind story from mosaic" })).toBeVisible();
    expect(screen.getByTestId("project-behind-story-body")).not.toBeVisible();
  });

  it("switches between layered and split views without resetting the revealed story", async () => {
    const user = userEvent.setup();
    const { rerender } = renderStory();
    await user.click(screen.getByRole("button", { name: "Reveal story" }));
    rerender(storyView(true));
    expect(screen.getByTestId("project-behind-story")).toHaveAttribute("data-story-layout", "split");
    expect(screen.getByText(story.constraint)).toBeVisible();
    expect(screen.getAllByText("The original project description.")).toHaveLength(1);
    rerender(storyView(false));
    expect(screen.getByTestId("project-behind-story")).toHaveAttribute("data-story-layout", "layered");
    expect(screen.getByText(story.constraint)).toBeVisible();
  });

  it("keeps keyboard activation static", () => {
    renderStory();
    fireEvent.click(screen.getByRole("button", { name: "Reveal story" }), { detail: 0 });
    expect(screen.getByTestId("project-behind-story")).toHaveAttribute("data-animate", "false");
  });
});
