import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import {
  renderJ2,
  switchOf,
  withControls,
} from "../mocks/notification-preferences-test-kit";
import { notificationPreferencesService } from "../services";

const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
const FOUR = ["Approvals waiting", "Alerts", "Reports", "Quarantine"];

const switchNames = () =>
  screen.getAllByRole("switch").map((each) => each.getAttribute("aria-label"));

describe("J2 · Notification preferences", () => {
  withControls();

  it("J2 shows the four events with their choices", async () => {
    renderJ2();
    await switchOf("Approvals waiting");
    expect(switchNames()).toEqual(FOUR.map((name) => `${name}, email`));
    for (const name of FOUR) expect(await switchOf(name)).toBeChecked();
    expect(screen.getByText("When a KPI alert fires")).toBeInTheDocument();
    expect(screen.getByText("Applies to North region")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Notification preferences",
      }),
    ).toBeInTheDocument();
  });

  it("J2 saves the preferences", async () => {
    const replace = vi.spyOn(notificationPreferencesService, "replace");
    renderJ2();
    const user = userEvent.setup();
    const save = await screen.findByRole("button", { name: "Save changes" });
    expect(save).toBeDisabled();
    await user.click(await switchOf("Reports"));
    expect(await switchOf("Reports")).not.toBeChecked();
    await user.click(save);
    expect(
      await screen.findByText("Notification preferences saved"),
    ).toBeInTheDocument();
    expect(replace).toHaveBeenCalledTimes(1);
    const [, body, options] = replace.mock.calls[0] ?? [];
    expect(body?.preferences).toHaveLength(4);
    expect(body?.preferences[2]).toEqual({
      event_kind: "report_sent",
      channels: { email: false },
    });
    expect(options?.idempotencyKey).toMatch(/.+/);
    await waitFor(() => expect(save).toBeDisabled());
  });

  it("J2 hides events the person cannot receive", async () => {
    renderJ2(`?workspace=${SOUTH}`);
    await switchOf("Alerts");
    expect(switchNames()).toEqual(["Alerts, email", "Reports, email"]);
    expect(await switchOf("Reports")).not.toBeChecked();
  });

  it("J2 keeps the changes after a failed save", async () => {
    setMockControls({ variants: { account: "preferencesSaveFails" } });
    renderJ2();
    const user = userEvent.setup();
    await user.click(await switchOf("Alerts"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save your notification settings. Your changes are kept. Try again.",
    );
    expect(await switchOf("Alerts")).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  it("J2 guards unsaved changes", async () => {
    const { unsaved } = renderJ2();
    const user = userEvent.setup();
    await user.click(await switchOf("Quarantine"));
    await waitFor(() => expect(unsaved.getState().dirty.size).toBe(1));
    await user.click(await switchOf("Quarantine"));
    await waitFor(() => expect(unsaved.getState().dirty.size).toBe(0));
  });

  it("J2 switches the workspace being edited", async () => {
    const { unsaved } = renderJ2();
    const user = userEvent.setup();
    await user.click(await switchOf("Alerts"));
    await user.click(screen.getByRole("combobox", { name: "Workspace" }));
    await user.click(
      await screen.findByRole("option", { name: "South region" }),
    );
    await waitFor(() => expect(unsaved.getState().asking).toBe("switch"));
    unsaved.getState().answer(true);
    expect(
      await screen.findByText("Applies to South region"),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("switch")).toHaveLength(2));
  });

  it("J2 handles a person with no workspace", async () => {
    setMockControls({ rolePreset: "org_admin_no_membership" });
    renderJ2();
    expect(await screen.findByText("No workspace yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Notification choices belong to a workspace. Create one to set them.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Create a workspace")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("J2 explains that turning off Reports leaves you out of list emails", async () => {
    renderJ2();
    const reports = await switchOf("Reports");
    const line = "Turn this off and you won't get reports sent to a list.";
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(reports).toHaveAccessibleDescription(expect.stringContaining(line));
  });

  it("J2 locks service alerts for workspace admins", async () => {
    setMockControls({ variants: { account: "preferencesWorkspaceAdmin" } });
    renderJ2();
    const locked = await switchOf("Service alerts");
    expect(locked).toBeChecked();
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByText("Always on for workspace admins"),
    ).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(locked);
    expect(locked).toBeChecked();
  });

  it("J2 does not show service alerts to other people", async () => {
    renderJ2();
    await switchOf("Alerts");
    expect(
      screen.queryByRole("switch", { name: "Service alerts, email" }),
    ).toBeNull();
  });
});
// Tests J2's acceptance criteria 1 to 6, 8, 12 and 13 against the mock service, the address and the guard's store.
