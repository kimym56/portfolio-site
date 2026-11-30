import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotFound from "@/app/not-found";

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn<() => string | null>(),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: usePathnameMock,
}));

describe("NotFound page", () => {
  beforeEach(() => {
    usePathnameMock.mockReturnValue("/missing-page");
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the 404 heading, explanation, requested path, and recovery links", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The page you’re looking for doesn’t exist or may have moved.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("/missing-page")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.getByRole("link", { name: "About Me" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });

  it("omits the requested path readout for internal /_not-found renders", () => {
    usePathnameMock.mockReturnValue("/_not-found");

    render(<NotFound />);

    expect(screen.queryByText("/_not-found")).not.toBeInTheDocument();
  });

  it("snaps the crooked 404 sheet onto the grid as an easter egg on activation", async () => {
    const user = userEvent.setup();
    render(<NotFound />);

    const sheet = screen.getByRole("button", {
      name: "Align the 404 sheet to the grid",
    });
    expect(sheet).toHaveAttribute("aria-pressed", "false");
    expect(sheet).toHaveAttribute("data-aligned", "false");

    await user.click(sheet);

    expect(sheet).toHaveAttribute("aria-pressed", "true");
    expect(sheet).toHaveAttribute("data-aligned", "true");
    expect(
      screen.getByText("Still 404, but at least it’s on the grid."),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(sheet).toHaveAttribute("aria-pressed", "false");
    expect(sheet).toHaveAttribute("data-aligned", "false");
  });
});
