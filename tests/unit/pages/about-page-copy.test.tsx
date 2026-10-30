import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";

describe("AboutPage copy", () => {
  it("presents the history without the previous biography", () => {
    render(<AboutPage />);
    expect(screen.getByRole("heading", { name: "About Me" })).toBeInTheDocument();
    expect(screen.getByText("YongMin Kim, based in Seoul, South Korea.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /I studied Computer Science at Yonsei/ })).toBeInTheDocument();
    expect(screen.queryByText(/I’m a developer interested/)).not.toBeInTheDocument();
  });
});
