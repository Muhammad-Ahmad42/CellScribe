import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { passwordStartHref } from "../lib/password-href";
import {
  renderProfile,
  resetProfile,
  testProfileWords,
  withProfileVariant,
} from "../mocks/profile-test-kit";

const leave = vi.hoisted(() => ({ leaveFor: vi.fn() }));

vi.mock("../lib/leave-for", () => leave);

const words = testProfileWords();

afterEach(() => {
  cleanup();
  leave.leaveFor.mockReset();
  resetProfile();
});

const changeButton = () =>
  screen.findByRole("button", { name: "Change password" });

describe("J1 Profile, the password and the guard", () => {
  it("J1 starts Keycloak's update-password action", async () => {
    const href = new URL(passwordStartHref("/account/profile"), "http://x");
    expect(href.pathname).toBe("/auth/change-password");
    expect(href.searchParams.get("kc_action")).toBe("UPDATE_PASSWORD");
    expect(href.searchParams.get("return_to")).toBe("/account/profile");
    const { container } = renderProfile();
    await userEvent.setup().click(await changeButton());
    await waitFor(() => expect(leave.leaveFor).toHaveBeenCalledTimes(1));
    expect(leave.leaveFor.mock.calls[0]?.[0]).toContain("/account/profile");
    expect(container.querySelector("input[type=password]")).toBeNull();
  });

  it("J1 shows a banner when the password page won't open", async () => {
    withProfileVariant("passwordStartFails");
    renderProfile();
    await userEvent.setup().click(await changeButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.banners.passwordFailed,
    );
    expect(leave.leaveFor).not.toHaveBeenCalled();
  });

  it("J1 handles the return from the password page", async () => {
    renderProfile("?kc_action_status=success");
    expect(
      await screen.findByText(words.toasts.passwordChanged),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveFocus(),
    );
    cleanup();
    renderProfile("?kc_action_status=cancelled");
    await screen.findByRole("textbox", { name: "Your name" });
    expect(screen.queryByText(words.toasts.passwordChanged)).toBeNull();
  });

  it("J1 guards unsaved changes", async () => {
    const { unsaved } = renderProfile();
    const user = userEvent.setup();
    const field = await screen.findByRole("textbox", { name: "Your name" });
    await user.type(field, " Khan");
    await waitFor(() => expect(unsaved.getState().dirty.size).toBe(1));
    await user.click(await changeButton());
    await waitFor(() => expect(unsaved.getState().asking).toBe("leave"));
    unsaved.getState().answer(false);
    await new Promise((done) => setTimeout(done, 20));
    expect(leave.leaveFor).not.toHaveBeenCalled();
    expect(field).toHaveValue("Muhammad Aziz Khan");
  });
});
// Unit tests of J1 (J1 §13, criteria 7 to 9): Keycloak's update-password start, the return, and the unsaved-changes guard.
