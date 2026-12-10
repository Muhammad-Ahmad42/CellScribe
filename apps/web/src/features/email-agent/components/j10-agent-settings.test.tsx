import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  asAdmin,
  renderAgentSettings,
  resetAgentSettings,
  testAgentSettingsWords,
  withAgentVariant,
} from "../mocks/agent-settings-test-kit";
import { agentSettingsService } from "../services";

const words = testAgentSettingsWords();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetAgentSettings();
});

const levels = () => screen.findByRole("radiogroup", { name: "Agent level" });
const save = () => screen.getByRole("button", { name: "Save changes" });

describe("J10 Email agent settings, Agent tab", () => {
  it("J10 shows the agent levels for the release", async () => {
    asAdmin();
    renderAgentSettings();
    const group = await levels();
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((radio) => radio.getAttribute("value"))).toEqual([
      "observe",
      "advise",
    ]);
    expect(within(group).getByRole("radio", { name: "Advise" })).toBeChecked();
    expect(screen.queryByText(/Act with approval/)).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      words.page.title,
    );
  });

  it("J10 saves the agent settings with If-Match", async () => {
    asAdmin();
    const spy = vi.spyOn(agentSettingsService, "update");
    const user = userEvent.setup();
    renderAgentSettings();
    await user.click(
      within(await levels()).getByRole("radio", { name: "Observe" }),
    );
    await user.click(save());
    expect(await screen.findByText(words.agent.saved)).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    const [, body, options] = spy.mock.calls[0] ?? [];
    expect(body).toEqual({ autonomy: "observe" });
    expect(options?.ifMatch).toBe('"7"');
    expect(options?.idempotencyKey).toEqual(expect.any(String));
    expect(
      await screen.findByText(words.agent.observeBanner, { exact: false }),
    ).toBeInTheDocument();
  });

  it("J10 offers the confidence floor", async () => {
    asAdmin();
    const user = userEvent.setup();
    renderAgentSettings();
    const floor = await screen.findByRole("combobox", {
      name: words.agent.floorLabel,
    });
    expect(floor).toHaveTextContent("70%");
    await user.click(floor);
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(
      Array.from({ length: 10 }, (_, step) => `${50 + step * 5}%`),
    );
  });

  it("J10 shows release rules and the reviewer-first switch", async () => {
    asAdmin();
    const user = userEvent.setup();
    renderAgentSettings();
    await levels();
    const kpi = screen.getByRole("switch", {
      name: words.agent.switchNames.kpi_report,
    });
    expect(screen.getAllByRole("switch")).toHaveLength(2);
    expect(screen.getByText(words.agent.ruleText.kpiOwn)).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: words.agent.listLabel }),
    ).toHaveTextContent("Optimisation team");
    await user.click(kpi);
    expect(
      screen.getByText(words.agent.ruleText.kpiReviewer),
    ).toBeInTheDocument();
    expect(screen.getByText(words.agent.fixedLine)).toBeInTheDocument();
  });

  it("J10 keeps typed values after a failed save", async () => {
    asAdmin();
    withAgentVariant("agentSettingsSaveError");
    const spy = vi.spyOn(agentSettingsService, "update");
    const user = userEvent.setup();
    renderAgentSettings();
    await user.click(
      within(await levels()).getByRole("radio", { name: "Observe" }),
    );
    await user.click(save());
    expect(await screen.findByText(words.form.saveFailed)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Observe" })).toBeChecked();
    withAgentVariant("");
    await user.click(save());
    expect(await screen.findByText(words.agent.saved)).toBeInTheDocument();
    const keys = spy.mock.calls.map(([, , options]) => options.idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
  });

  it("J10 shows the changed banner and keeps the input after a 412", async () => {
    asAdmin();
    withAgentVariant("agentSettingsChanged");
    const user = userEvent.setup();
    renderAgentSettings();
    await user.click(
      within(await levels()).getByRole("radio", { name: "Observe" }),
    );
    await user.click(save());
    expect(await screen.findByText(words.form.changedLead)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Observe" })).toBeChecked();
  });

  it("J10 asks for a fresh two-step check to turn reviewer first off", async () => {
    asAdmin();
    withAgentVariant("agentSettingsMfaRequired");
    const user = userEvent.setup();
    renderAgentSettings();
    await levels();
    const kpi = screen.getByRole("switch", {
      name: words.agent.switchNames.kpi_report,
    });
    expect(kpi).toBeChecked();
    await user.click(kpi);
    await user.click(save());
    await waitFor(() =>
      expect(screen.getByText(words.form.mfaLead)).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: words.form.mfaAction }),
    ).toBeVisible();
  });
});
// Unit tests for J10's Agent tab (J10 §13): the levels, the PATCH with If-Match, the floor, the rules, and failed saves.
