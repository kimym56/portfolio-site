import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import NotFound from "@/app/not-found";

describe("NotFound page", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders centered 404 copy without extra navigation links or pathname readout", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Something’s missing here. You can’t fix the link, but you can fix the kerning.",
      ),
    ).toBeInTheDocument();

    expect(screen.queryByRole("link", { name: "Go home" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Projects" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Check kerning" }),
    ).not.toBeInTheDocument();
  });

  it("plays through 404 -> WAVE -> TYPE rounds via keyboard", async () => {
    const user = userEvent.setup();
    render(<NotFound />);

    const glyph0 = screen.getByRole("button", {
      name: /Kern the letter 0 in 404/,
    });
    glyph0.focus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");

    await user.click(screen.getByRole("button", { name: "Check kerning" }));
    expect(screen.getByRole("status")).toHaveTextContent(/% · /);

    await user.click(screen.getByRole("button", { name: "Next word →" }));
    const glyphA = screen.getByRole("button", {
      name: /Kern the letter A in WAVE/,
    });
    expect(
      screen.getByRole("button", { name: /Kern the letter V in WAVE/ }),
    ).toBeInTheDocument();

    glyphA.focus();
    await user.keyboard("{ArrowRight}");
    await user.click(screen.getByRole("button", { name: "Check kerning" }));
    await user.click(screen.getByRole("button", { name: "Next word →" }));

    expect(
      screen.getByRole("button", { name: /Kern the letter Y in TYPE/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Kern the letter P in TYPE/ }),
    ).toBeInTheDocument();
  });
});
