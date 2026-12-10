import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NoPermission } from "./no-permission";

describe("NoPermission (A8, 05 §11)", () => {
  it("is a page with an h1, a line, the admin line and one action", async () => {
    const onAction = vi.fn();
    const { container } = render(
      <NoPermission
        title="You can't open this page"
        description="Opening Approvals needs the reviewer role."
        adminLine="Ask Dana to give you access."
        actionLabel="Switch workspace"
        onAction={onAction}
      />,
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "You can't open this page",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ask Dana to give you access."),
    ).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Switch workspace" }),
    );
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("offers a tertiary secondary action and omits absent ones", async () => {
    const onSecondary = vi.fn();
    render(
      <NoPermission
        title="Not in a workspace"
        description="Your account isn't in any workspace."
        secondaryLabel="Sign out"
        onSecondary={onSecondary}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSecondary).toHaveBeenCalledOnce();
  });
});
// Unit tests of the No permission page: heading, lines, icon and actions.
