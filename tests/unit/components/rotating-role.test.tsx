import { RotatingRole } from "@/components/rotating-role";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const roles = ["Design Engineer", "UX Engineer", "Frontend Engineer"];
const prefix = "I am a";

describe("controlled role", () => {
  it("exposes only the active label to assistive technology while reserving space", () => {
    render(<h1><RotatingRole prefix={prefix} roles={roles} activeIndex={0} reducedMotion onTransitionComplete={vi.fn()} /></h1>);
    expect(screen.getByRole("heading", { name: `${prefix} ${roles[0]}` })).toBeInTheDocument();
    expect(screen.getByTestId("rotating-role-stack").querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
    expect(screen.getAllByTestId("rotating-role")).toHaveLength(1);
  });

  it("keeps the wrapper and switches immediately in the static variant", () => {
    const complete = vi.fn();
    const { rerender } = render(<RotatingRole prefix={prefix} roles={roles} activeIndex={0} reducedMotion onTransitionComplete={complete} />);
    const wrapper = screen.getByTestId("rotating-role-stack");
    rerender(<RotatingRole prefix={prefix} roles={roles} activeIndex={1} reducedMotion onTransitionComplete={complete} />);
    expect(screen.getByTestId("rotating-role-stack")).toBe(wrapper);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(roles[1]);
    expect(complete).not.toHaveBeenCalled();
  });

  it("renders the initial animated-mode label visibly without a mount fade or blur", () => {
    render(<RotatingRole prefix={prefix} roles={roles} activeIndex={0} reducedMotion={false} onTransitionComplete={vi.fn()} />);
    expect(screen.getByTestId("rotating-role")).toHaveStyle({ opacity: "1" });
    for (const char of screen.getByTestId("rotating-role").querySelectorAll("[data-role-char]")) {
      expect(char).toHaveStyle({ opacity: "1", filter: "blur(0em)", transform: "rotateX(0deg)" });
    }
  });

  it("keeps the shared phrase still and exposes separate motion words and characters", () => {
    const { rerender } = render(<h1><RotatingRole prefix={prefix} roles={roles} activeIndex={0} reducedMotion={false} onTransitionComplete={vi.fn()} /></h1>);
    expect(screen.getByRole("heading", { name: `${prefix} ${roles[0]}` })).toBeInTheDocument();
    expect(screen.getByTestId("rotating-role").querySelectorAll('[data-role-word]')).toHaveLength(2);
    expect(screen.getByTestId("rotating-role").querySelectorAll('[data-role-char]')).toHaveLength(roles[0].replace(/\s+/g, "").length);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(roles[0]);
    rerender(<h1><RotatingRole prefix={prefix} roles={roles} activeIndex={1} reducedMotion onTransitionComplete={vi.fn()} /></h1>);
    expect(screen.getByRole("heading", { name: `${prefix} ${roles[1]}` })).toBeInTheDocument();
    expect(screen.getByTestId("rotating-role").querySelectorAll('[data-role-word]')).toHaveLength(0);
    expect(screen.getByTestId("rotating-role").querySelectorAll('[data-role-char]')).toHaveLength(0);
  });

  it("handles empty roles and normalizes a controlled index", () => {
    const { rerender } = render(<RotatingRole prefix={prefix} roles={[]} activeIndex={0} reducedMotion onTransitionComplete={vi.fn()} />);
    expect(screen.queryByTestId("rotating-role")).not.toBeInTheDocument();
    rerender(<RotatingRole prefix={prefix} roles={roles} activeIndex={-1} reducedMotion onTransitionComplete={vi.fn()} />);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(roles[2]);
  });
});
