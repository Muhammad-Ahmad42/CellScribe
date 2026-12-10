import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  bellGlyph,
  chevronLeftGlyph,
  chevronRightGlyph,
  houseGlyph,
} from "@/components/ui/icons";

import { IconButton } from "./icon-button";

describe("IconButton (Buttons board)", () => {
  it("is named by its label, since it shows no text", () => {
    render(<IconButton icon={bellGlyph} label="Notifications" />);
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
  });

  it("adds the notification dot, hidden from assistive technology", () => {
    const { container } = render(
      <IconButton icon={bellGlyph} label="Notifications" dot />,
    );
    expect(
      container.querySelector("span[aria-hidden='true']")?.className,
    ).toContain("bg-critical");
  });

  it("takes the rail's colours and its round current pill (B43)", () => {
    render(<IconButton icon={houseGlyph} label="Home" tone="rail" current />);
    const button = screen.getByRole("button", { name: "Home" });
    expect(button.className).toContain("text-on-nav-active");
    expect(button.className).toContain("bg-nav-active");
    expect(button.className).toContain("rounded-full");
    expect(button.className).not.toContain("text-text-muted");
  });

  it("holds the avatar in the 44-wide account form, named by its label", () => {
    const { container } = render(
      <IconButton avatar="MA" label="Your account" />,
    );
    const button = screen.getByRole("button", { name: "Your account" });
    expect(button.className).toContain("w-account-button");
    expect(button).toHaveTextContent("MA");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("grows its hit area to 44 on coarse pointers, keeping its drawn size (C1 §10)", () => {
    render(<IconButton icon={bellGlyph} label="Notifications" />);
    const button = screen.getByRole("button", { name: "Notifications" });
    expect(button.className).toContain("pointer-coarse:after:absolute");
    expect(button.className).toContain("var(--spacing-target-touch)");
    expect(button.className).toContain("size-control");
  });

  it("fades to the disabled opacity when disabled, as the boards draw it", () => {
    render(
      <IconButton icon={chevronLeftGlyph} label="Previous page" disabled />,
    );
    const button = screen.getByRole("button", { name: "Previous page" });
    expect(button).toBeDisabled();
    expect(button.className).toContain("disabled:opacity-(--opacity-disabled)");
  });

  it("draws the 24 size with the small radius", () => {
    render(<IconButton icon={chevronRightGlyph} label="Show" size="xs" />);
    const button = screen.getByRole("button", { name: "Show" });
    expect(button.className).toContain("size-target-pointer");
    expect(button.className).toContain("rounded-control-sm");
  });
});
// Unit tests of the IconButton: its name, the dot, the rail tone and current pill, the account form and the 24 size.
