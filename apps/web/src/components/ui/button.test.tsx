import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";

describe("Button (Buttons board)", () => {
  it("is a plain button by default, so it never submits a form by accident", () => {
    render(<Button>{"Approve"}</Button>);
    expect(screen.getByRole("button", { name: "Approve" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("shows the spinning arc and reports itself busy while loading", () => {
    const { container } = render(<Button loading>{"Sending"}</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "animate-spinner",
    );
  });

  it("draws its kind and size from the tokens", () => {
    render(
      <Button kind="primary" size="sm">
        {"Approve"}
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button.className).toContain("bg-primary");
    expect(button.className).toContain("h-control-sm");
    expect(button.className).not.toMatch(/(^|\s)h-control(\s|$)/);
  });

  it("lends its look to a link when asked", () => {
    render(
      <Button asChild kind="tertiary">
        <a href="#report">{"Open the report"}</a>
      </Button>,
    );
    expect(
      screen.getByRole("link", { name: "Open the report" }).className,
    ).toContain("text-primary-text");
  });

  it("keeps a disabled secondary button on the ground's glass, and the rest on the solid fill", () => {
    render(
      <>
        <Button aria-disabled>{"Upload files"}</Button>
        <Button kind="primary" aria-disabled>
          {"Approve"}
        </Button>
      </>,
    );
    const secondary = screen.getByRole("button", { name: "Upload files" });
    expect(secondary.classList).toContain(
      "aria-disabled:bg-control-fill-disabled",
    );
    expect(secondary.classList).not.toContain("aria-disabled:bg-surface-3");
    expect(screen.getByRole("button", { name: "Approve" }).classList).toContain(
      "aria-disabled:bg-surface-3",
    );
  });

  it("takes the touch height, and the sign-in label with lg", () => {
    render(
      <>
        <Button touch>{"Touch"}</Button>
        <Button kind="primary" size="lg" touch block>
          {"Sign in"}
        </Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Touch" }).className).toContain(
      "h-control-touch",
    );
    const large = screen.getByRole("button", { name: "Sign in" });
    expect(large.className).toContain("h-control-touch");
    expect(large.className).toContain("text-sign-in-action");
    expect(large.className).not.toContain("h-control-lg");
    expect(large.className).not.toContain("text-control-lg");
  });
});
// Unit tests of the Button: its type, the loading state, its classes and the link form.
