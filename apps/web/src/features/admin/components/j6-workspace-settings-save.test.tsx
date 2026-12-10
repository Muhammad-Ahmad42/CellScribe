import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import {
  renderWorkspaceSettings,
  resetWorkspaceSettings,
  textField,
} from "../mocks/workspace-settings-test-kit";
import { workspaceSettingsService } from "../services";

const PSCELL_TARGET = "Target for PSCell change success, in %";
const PSCELL_ALARM = "Alarm level for PSCell change success, in %";

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetWorkspaceSettings();
});

async function replace(name: string, value: string) {
  const user = userEvent.setup();
  const field = await textField(name);
  await user.clear(field);
  if (value) await user.type(field, value);
  return { user, field };
}

const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Save changes" }));

describe("J6 Workspace settings saves", () => {
  it("J6 shows each field message under its field", async () => {
    renderWorkspaceSettings();
    await replace("Workspace name", "");
    await replace("Operator name", "S");
    await replace("Data health threshold", "120");
    await replace("Stale after", "10");
    await replace(PSCELL_TARGET, "abc");
    const { user, field } = await replace(PSCELL_ALARM, "99");
    await replace("Target for Call drop rate, in %", "2");
    await replace("Alarm level for Call drop rate, in %", "1");
    await save(user);
    expect(
      await screen.findByText("Enter a name for the workspace"),
    ).toBeInTheDocument();
    expect(screen.getByText("Use 2 to 120 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter a score from 0 to 100")).toBeInTheDocument();
    expect(
      screen.getByText("Enter a number of hours from 24 to 72"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Enter a number, or leave it empty"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The alarm level must be at or above the target, since lower is better",
      ),
    ).toBeInTheDocument();
    expect(field).toHaveValue("99");
    expect(
      screen.getByRole("textbox", { name: "Workspace name" }),
    ).toHaveFocus();
  });

  it("J6 puts a 422 under its field and keeps the input", async () => {
    renderWorkspaceSettings({ variant: "workspaceSettingsInvalid" });
    const { user, field } = await replace("Workspace name", "North region two");
    await save(user);
    expect(
      await screen.findByText("Use 2 to 80 characters"),
    ).toBeInTheDocument();
    expect(field).toHaveValue("North region two");
  });

  it("J6 saves only the parts that changed", async () => {
    const settings = vi.spyOn(workspaceSettingsService, "updateSettings");
    const kpi = vi.spyOn(workspaceSettingsService, "updateKpi");
    renderWorkspaceSettings();
    await replace("Operator name", "Sample Telecom KSA");
    const { user } = await replace(PSCELL_TARGET, "97");
    await save(user);
    expect(await screen.findByText("Settings saved")).toBeInTheDocument();
    expect(settings).toHaveBeenCalledTimes(1);
    const [, body, options] = settings.mock.calls[0] ?? [];
    expect(body).toEqual({ operator_name: "Sample Telecom KSA" });
    expect(options?.ifMatch).toBe('"4"');
    expect(options?.idempotencyKey).toEqual(expect.any(String));
    expect(kpi).toHaveBeenCalledTimes(1);
    const [, slot, kpiBody, kpiOptions] = kpi.mock.calls[0] ?? [];
    expect(slot).toBe(1);
    expect(kpiBody).toEqual({ target: 97 });
    expect(kpiOptions?.ifMatch).toBe('"1"');
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toHaveAttribute("aria-disabled", "true"),
    );
  });

  it("J6 renames the workspace in its header after the save", async () => {
    renderWorkspaceSettings();
    const { user } = await replace("Workspace name", "North cluster");
    await save(user);
    expect(
      await screen.findByText(/^North cluster · Asia\/Riyadh/),
    ).toBeInTheDocument();
  });

  it("J6 handles a conflict and a partial save", async () => {
    const first = renderWorkspaceSettings({
      variant: "workspaceSettingsConflict",
    });
    const { user, field } = await replace("Workspace name", "North cluster");
    await save(user);
    expect(
      await screen.findByText("These settings changed since you opened them."),
    ).toBeInTheDocument();
    expect(field).toHaveValue("North cluster");
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "Operator name" }),
      ).toHaveValue("Sample Telecom Group"),
    );
    first.unmount();
    resetWorkspaceSettings();
    renderWorkspaceSettings({ variant: "workspaceSettingsKpiSaveFails" });
    await replace("Region", "North east");
    const kept = await replace(PSCELL_TARGET, "97");
    await save(kept.user);
    expect(
      await screen.findByText("Some changes weren't saved."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /^Workspace and data health saved; the rest are still in the form/,
      ),
    ).toBeInTheDocument();
    expect(kept.field).toHaveValue("97");
  });

  it("J6 shows the critical banner when the save fails", async () => {
    renderWorkspaceSettings({ variant: "workspaceSettingsSaveFails" });
    const { user, field } = await replace("Region", "North east");
    await save(user);
    expect(
      await screen.findByText(
        "Couldn't save the settings. Your changes are kept. Try again.",
      ),
    ).toBeInTheDocument();
    expect(field).toHaveValue("North east");
  });
});
// J6's save tests (J6 §13): field messages, a 422, only changed parts sent, the new name, a conflict, a partial save and a failed save.
