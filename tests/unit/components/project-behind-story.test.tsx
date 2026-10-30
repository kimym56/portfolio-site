import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProjectBehindStory } from "@/components/project-behind-story";

const story = {
  teaser: "The decision behind the interface.",
  constraint: "Customer information arrives during a live conversation.",
  decision: "Keep the customer context beside the conversation.",
  reflection: "Context should support the active conversation.",
};

function renderStory() {
  return render(
    <ProjectBehindStory projectTitle="Sellpath" story={story}>
      <h3>Project overview</h3>
      <p>The original project description.</p>
    </ProjectBehindStory>,
  );
}

describe("ProjectBehindStory", () => {
  it("starts with a clickable mosaic and an explicit split-view button", () => {
    renderStory();
    expect(screen.getByRole("button", { name: "Reveal Behind story from mosaic" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reveal Behind story" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Switch to split view" })).toBeInTheDocument();
    expect(screen.getByTestId("project-behind-story-body")).not.toBeVisible();
    expect(screen.getByText("The original project description.")).toBeVisible();
  });

  it("reveals the mosaic and keeps focus on the persistent reveal control", async () => {
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Reveal Behind story from mosaic" }));
    expect(screen.getByText(story.constraint)).toBeVisible();
    const hide = screen.getByRole("button", { name: "Hide Behind story" });
    expect(hide).toHaveFocus();
    expect(hide).toHaveAttribute("aria-expanded", "true");
    await user.click(hide);
    expect(screen.getByRole("button", { name: "Reveal Behind story from mosaic" })).toBeVisible();
    expect(screen.getByTestId("project-behind-story-body")).not.toBeVisible();
  });

  it("switches between layered and split views without resetting the revealed story", async () => {
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Reveal Behind story" }));
    await user.click(screen.getByRole("button", { name: "Switch to split view" }));
    expect(screen.getByTestId("project-behind-story")).toHaveAttribute("data-story-layout", "split");
    expect(screen.getByText(story.constraint)).toBeVisible();
    expect(screen.getAllByText("The original project description.")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Switch to layered view" }));
    expect(screen.getByTestId("project-behind-story")).toHaveAttribute("data-story-layout", "layered");
    expect(screen.getByText(story.constraint)).toBeVisible();
  });

  it("keeps keyboard activation static", () => {
    renderStory();
    fireEvent.click(screen.getByRole("button", { name: "Reveal Behind story" }), { detail: 0 });
    expect(screen.getByTestId("project-behind-story")).toHaveAttribute("data-animate", "false");
  });
});
