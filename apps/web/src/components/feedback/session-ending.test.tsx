import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SessionEnding } from "./session-ending";

const words = {
  title: "Your session ends in 2:00",
  description: "Unsaved edits are kept.",
  signOutLabel: "Sign out",
  stayLabel: "Stay signed in",
};

function setup(extra = {}) {
  const onSignOut = vi.fn();
  const onStay = vi.fn();
  render(
    <SessionEnding
      {...words}
      onSignOut={onSignOut}
      onStay={onStay}
      {...extra}
    />,
  );
  return { onSignOut, onStay };
}

describe("SessionEnding (O14)", () => {
  it("is an alert dialog named by its title and described by its line", () => {
    setup();
    const dialog = screen.getByRole("alertdialog", { name: words.title });
    expect(dialog).toHaveAccessibleDescription(words.description);
    expect(dialog).not.toHaveAttribute("aria-modal");
    expect(dialog.className).toContain("max-w-session-bar");
  });

  it("focuses Stay signed in and acts on both buttons", async () => {
    const { onSignOut, onStay } = setup();
    const stay = screen.getByRole("button", { name: "Stay signed in" });
    expect(stay).toHaveFocus();
    await userEvent.click(stay);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onStay).toHaveBeenCalledOnce();
    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it("stays signed in on Escape", async () => {
    const { onStay, onSignOut } = setup();
    await userEvent.keyboard("{Escape}");
    expect(onStay).toHaveBeenCalledOnce();
    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("shows a failure as an alert and the renewing state as busy", () => {
    setup({ errorLine: "Couldn't keep you signed in.", renewing: true });
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't keep you");
    expect(
      screen.getByRole("button", { name: "Stay signed in" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("holds a polite status for the time-left messages", () => {
    setup({ statusMessage: "1 minute left." });
    expect(screen.getByRole("status")).toHaveTextContent("1 minute left.");
  });
});
// Unit tests of the session ending bar: role, focus, Escape, failure and status.
