import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectDetail } from "@/components/project-detail";
import { PROJECTS } from "@/lib/projects";

function renderSellpath() {
  render(<ProjectDetail project={PROJECTS[0]} backLabel="Back" visitLabel="Visit" onBack={vi.fn()} shouldReduceMotion />);
}

afterEach(() => { document.documentElement.dataset.theme = "light"; });

describe("Sellpath image previews", () => {
  it("offers clickable screenshots without demo controls or a separate enlarge icon", () => {
    renderSellpath();
    expect(screen.queryByRole("button", { name: /Open interactive preview:/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Try interactive demo")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Enlarge image:/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /View larger image:/ })).toHaveLength(8);
  });

  it("enlarges the dashboard diagram in the shared lightbox and restores focus after Escape", () => {
    renderSellpath();
    const trigger = screen.getByRole("button", { name: /View larger image: Before and after dashboard diagram/ });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Expanded project image" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/images/projects/sellpath-dashboard-steady.svg");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("switches the dashboard diagram and its lightbox with the site theme", async () => {
    document.documentElement.dataset.theme = "light";
    renderSellpath();
    const trigger = screen.getByRole("button", { name: /View larger image: Before and after dashboard diagram/ });
    expect(within(trigger).getByRole("img")).toHaveAttribute("src", "/images/projects/sellpath-dashboard-steady.svg");
    await act(async () => { document.documentElement.dataset.theme = "dark"; });
    await waitFor(() => expect(within(trigger).getByRole("img")).toHaveAttribute("src", "/images/projects/sellpath-dashboard-steady-dark.svg"));
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Expanded project image" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/images/projects/sellpath-dashboard-steady-dark.svg");
    fireEvent.keyDown(window, { key: "Escape" });
    await act(async () => { document.documentElement.dataset.theme = "light"; });
    await waitFor(() => expect(within(trigger).getByRole("img")).toHaveAttribute("src", "/images/projects/sellpath-dashboard-steady.svg"));
    fireEvent.click(trigger);
    expect(within(screen.getByRole("dialog")).getByRole("img")).toHaveAttribute("src", "/images/projects/sellpath-dashboard-steady.svg");
  });

  it.each([0, 1, 2])("keeps image %i clickable to open the preview", (index) => {
    renderSellpath();
    const image = screen.getAllByRole("button", { name: /View larger image:/ })[index];
    fireEvent.click(image);
    const dialog = screen.getByRole("dialog", { name: "Expanded project image" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("alt", PROJECTS[0].media?.[index].type === "image" ? PROJECTS[0].media[index].alt : "");
    const close = within(dialog).getByRole("button", { name: "Close image preview" });
    expect(close).not.toHaveTextContent("Close");
    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /View larger image:/ })[index]);
    expect(screen.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
  });
});
