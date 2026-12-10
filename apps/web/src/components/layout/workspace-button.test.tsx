import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { WorkspaceButton } from "./workspace-button";

describe("WorkspaceButton (Navigation board, C1, O1)", () => {
  it("names the workspace and what it does, with the mark hidden", () => {
    render(
      <WorkspaceButton
        name="North region"
        label="North region, switch workspace"
      />,
    );
    const button = screen.getByRole("button", {
      name: "North region, switch workspace",
    });
    expect(button).toHaveAttribute("aria-haspopup", "menu");
    expect(button).not.toHaveAttribute("aria-label");
    expect(button).toHaveAttribute("type", "button");
    expect(screen.getByText("N")).toHaveAttribute("aria-hidden", "true");
  });

  it("raises a click for the switcher to open", async () => {
    const onClick = vi.fn();
    render(
      <WorkspaceButton
        name="North region"
        label="North region, switch workspace"
        onClick={onClick}
        aria-expanded={false}
      />,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("button")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("takes a given mark over the first letter", () => {
    render(<WorkspaceButton name="North region" label="Switch" mark="NR" />);
    expect(screen.getByText("NR")).toBeInTheDocument();
  });

  it("shows only the mark in the phone form, keeping its name", () => {
    render(
      <WorkspaceButton
        name="North region"
        label="North region, switch workspace"
        compact
      />,
    );
    expect(screen.queryByText("North region")).toBeNull();
    expect(
      screen.getByRole("button", { name: "North region, switch workspace" })
        .className,
    ).toContain("size-ws-mark");
  });

  it("draws the small form with a 24 mark, and can drop the chevrons", () => {
    const { container } = render(
      <WorkspaceButton
        name="North region"
        label="North region, switch workspace"
        size="sm"
        chevron={false}
      />,
    );
    expect(screen.getByRole("button").className).toContain("h-control-sm");
    expect(screen.getByText("N").className).toContain("size-6");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("draws the small phone mark at 24", () => {
    render(
      <WorkspaceButton name="North region" label="Switch" size="sm" compact />,
    );
    const className = screen.getByRole("button").className;
    expect(className).toContain("size-6");
    expect(className).not.toContain("size-ws-mark");
  });
});
// Unit tests of the workspace button: its name, the click it raises, the mark, the phone form and the small form.
