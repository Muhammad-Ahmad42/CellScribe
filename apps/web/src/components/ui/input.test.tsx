import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { searchGlyph } from "@/components/ui/icons";

import { Input } from "./input";

describe("Input (Inputs board)", () => {
  it("is a plain input with no wrapper", () => {
    const { container } = render(<Input aria-label="Name" />);
    expect(container.firstElementChild?.tagName).toBe("INPUT");
  });

  it("makes room for a leading icon and shows a key hint", () => {
    const { container } = render(
      <Input aria-label="Find" icon={searchGlyph} kbd="/" />,
    );
    expect(screen.getByLabelText("Find").className).toContain(
      "ps-input-icon-start",
    );
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("/").tagName).toBe("KBD");
  });

  it("carries the disabled, read-only and invalid states", () => {
    render(
      <>
        <Input aria-label="a" disabled />
        <Input aria-label="b" readOnly />
        <Input aria-label="c" aria-invalid />
      </>,
    );
    expect(screen.getByLabelText("a")).toBeDisabled();
    expect(screen.getByLabelText("b")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("c")).toBeInvalid();
  });

  it("takes the touch height", () => {
    render(<Input aria-label="Email" touch />);
    expect(screen.getByLabelText("Email").className).toContain(
      "h-control-touch",
    );
  });

  it("toggles a password between masked and plain from its action", async () => {
    render(
      <Input
        aria-label="Password"
        type="password"
        touch
        reveal={{ showLabel: "Show password", hideLabel: "Hide password" }}
      />,
    );
    const field = screen.getByLabelText("Password");
    expect(field).toHaveAttribute("type", "password");
    expect(field.className).toContain("pe-12");
    const show = screen.getByRole("button", { name: "Show password" });
    expect(show).toHaveAttribute("aria-pressed", "false");
    expect(show.className).toContain("end-input-action-offset");
    await userEvent.click(show);
    const hide = screen.getByRole("button", { name: "Hide password" });
    expect(hide).toHaveAttribute("aria-pressed", "true");
    expect(hide).toHaveFocus();
    expect(field).toHaveAttribute("type", "text");
    await userEvent.click(hide);
    expect(field).toHaveAttribute("type", "password");
  });
});
// Unit tests of the input: its roles, states and events.
