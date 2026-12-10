import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  renderWorkspaceSettings,
  resetWorkspaceSettings,
  testWorkspaceSettingsWords,
  textField,
} from "../mocks/workspace-settings-test-kit";

const words = testWorkspaceSettingsWords();

beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.releasePointerCapture = () => {};
});

afterEach(() => {
  cleanup();
  resetWorkspaceSettings();
});

describe("J6 Workspace settings", () => {
  it("J6 shows the workspace settings with their help text", async () => {
    renderWorkspaceSettings();
    expect(await textField("Workspace name")).toHaveValue("North region");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Workspace settings",
    );
    expect(
      screen.getByText(/^North region · Asia\/Riyadh · UTC\+03:00$/),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Operator name" })).toHaveValue(
      "Sample Telecom",
    );
    expect(screen.getByRole("textbox", { name: "Region" })).toHaveValue(
      "North",
    );
    const id = screen.getByRole("textbox", { name: "Workspace ID" });
    expect(id).toHaveValue("019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10");
    expect(id).toHaveAttribute("readonly");
    expect(
      screen.getByRole("textbox", { name: "Data health threshold" }),
    ).toHaveValue("80");
    expect(screen.getByRole("textbox", { name: "Stale after" })).toHaveValue(
      "26",
    );
    for (const line of [
      words.details.nameHelp,
      words.details.operatorHelp,
      words.details.regionHelp,
      words.details.zoneHelp,
      words.details.idHelp,
      words.health.thresholdHelp,
      words.health.staleHelp,
      words.kpis.hint,
    ]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    for (const name of ["Workspace", "Data health", "KPI thresholds"]) {
      expect(screen.getAllByRole("region", { name })[0]).toBeInTheDocument();
    }
    const target = await textField("Target for PSCell change success, in %");
    expect(target).toHaveValue("98");
    expect(
      screen.getByRole("textbox", {
        name: "Target for DL throughput, in Mbps",
      }),
    ).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("J6 locks the time zone to the organisation admin", async () => {
    renderWorkspaceSettings({ preset: "workspace_admin" });
    const zone = await textField("Time zone");
    expect(zone).toHaveAttribute("readonly");
    expect(zone).toHaveValue("Asia/Riyadh · UTC+03:00");
    expect(
      screen.getByText("Set by your organisation admin."),
    ).toBeInTheDocument();
    const name = screen.getByRole("textbox", { name: "Workspace name" });
    expect(name).not.toHaveAttribute("readonly");
    expect(screen.getByRole("textbox", { name: "Region" })).not.toHaveAttribute(
      "readonly",
    );
    expect(screen.queryByText(words.viewOnlyLead)).toBeNull();
  });

  it("J6 is view only without a write capability", async () => {
    renderWorkspaceSettings({ preset: "engineer" });
    expect(await textField("Workspace name")).toHaveAttribute("readonly");
    expect(screen.getByText("View only.")).toBeInTheDocument();
    expect(
      screen.getByText("Workspace admins can change these settings."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(
      await textField("Target for PSCell change success, in %"),
    ).toHaveAttribute("readonly");
    expect(
      screen.getByRole("textbox", { name: "Stale after" }),
    ).toHaveAttribute("readonly");
  });

  it("J6 warns before a time zone change", async () => {
    const user = userEvent.setup();
    renderWorkspaceSettings();
    await textField("Workspace name");
    expect(
      screen.queryByText(/Days already loaded keep their dates/),
    ).toBeNull();
    await user.click(screen.getByRole("combobox", { name: "Time zone" }));
    await user.click(
      await screen.findByRole("option", { name: /^Europe\/London/ }),
    );
    const warning = await screen.findByText(
      /files are cut into days in Europe\/London/,
    );
    const zone = screen.getByRole("combobox", { name: "Time zone" });
    expect(zone.getAttribute("aria-describedby")).toContain(warning.id);
  });

  it("J6 shows the empty KPI table", async () => {
    renderWorkspaceSettings({ scenario: "empty" });
    const frame = await screen.findByRole("region", { name: "KPI thresholds" });
    expect(await within(frame).findByText("No KPIs yet")).toBeInTheDocument();
    expect(within(frame).getByText(words.kpis.emptyLine)).toBeInTheDocument();
    const link = within(frame).getByRole("link", {
      name: "Open file formats and mapping",
    });
    expect(link.getAttribute("href")).toMatch(/\/settings\/file-formats$/);
  });

  it("J6 shows the KPI part's error while the cards still work", async () => {
    renderWorkspaceSettings({ variant: "workspaceSettingsKpisFail" });
    expect(
      await screen.findByText("Couldn't load the KPI thresholds"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Workspace name" }),
    ).not.toHaveAttribute("readonly");
  });

  it("J6 guards unsaved changes", async () => {
    const user = userEvent.setup();
    const { unsaved } = renderWorkspaceSettings();
    const region = await textField("Region");
    expect(unsaved.getState().dirty.size).toBe(0);
    await user.type(region, " east");
    await waitFor(() => expect(unsaved.getState().dirty.size).toBe(1));
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).not.toHaveAttribute("aria-disabled");
  });
});
// J6's unit tests (J6 §13): the copy and values, the locked zone, view only, the zone warning, the empty and failed KPI parts, the guard.
