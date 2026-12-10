import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RailHomeLink } from "./rail-home-link";

const home = {
  href: "#start",
  label: "CellScribe home",
  wordmark: "CellScribe",
};

describe("RailHomeLink (Navigation board, C1)", () => {
  it("links the logo and wordmark to the start page", () => {
    render(<RailHomeLink home={home} />);
    const link = screen.getByRole("link", { name: "CellScribe home" });
    expect(link).toHaveAttribute("href", "#start");
    expect(link.className).toContain("h-rail-logo");
    expect(screen.getByText("CellScribe").className).toContain("text-wordmark");
  });

  it("shows the logo alone in the icon rail", () => {
    render(<RailHomeLink home={home} compact />);
    expect(screen.queryByText("CellScribe")).toBeNull();
    expect(screen.getByRole("link").className).toContain("mb-2");
  });
});
// Unit tests of the rail's logo row: the start-page link, the wordmark, and the icon rail's logo alone.
