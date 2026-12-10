import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearReportedErrors, reportError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { subscribeMockStream } from "@/lib/realtime/mocks";

import type * as ToolbarState from "./toolbar-state";
import { restoreToolbar } from "./toolbar-state";
import {
  openToolbar,
  pick,
  renderToolbar,
  resetToolbarWorld,
  toggleButton,
} from "./toolbar-test-kit";

const saved = vi.hoisted(() => [] as unknown[]);

vi.mock("./toolbar-state", async (original) => {
  const actual = await original<typeof ToolbarState>();
  return {
    ...actual,
    chooseAndReload: (change: unknown) => saved.push(change),
    resetAndReload: () => saved.push("reset"),
  };
});

beforeEach(() => {
  resetToolbarWorld();
  saved.length = 0;
});

afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  clearReportedErrors();
  vi.unstubAllGlobals();
});

describe("the development toolbar (06 §13)", () => {
  it("draws nothing before its choices are restored, as on the server", () => {
    renderToolbar();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens and closes its panel from a labelled toggle that keeps its size", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    expect(toggleButton()).toHaveAttribute("aria-expanded", "true");
    expect(toggleButton()).toHaveClass("shrink-0");
    expect(within(panel).getByLabelText("Role preset")).toHaveRole("combobox");
    await userEvent.click(toggleButton());
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("saves a role, a scenario and a source's variant through the kit's Select", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    await pick(panel, "Role preset", "Engineer");
    await pick(panel, "Scenario for every source", "Slow");
    const approvals = within(panel).getByRole("group", {
      name: "Approvals count",
    });
    await pick(approvals, "Fixture variant", "Many, 120");
    expect(saved).toEqual([
      { rolePreset: "engineer" },
      { scenario: "slow" },
      { variants: { approvals: "many" } },
    ]);
  }, 15_000);

  it("chooses with the keyboard alone", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    within(panel).getByLabelText("Release").focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{ArrowUp}{Enter}");
    expect(saved).toEqual([{ release: "mvp" }]);
  });

  it("plays a mock live event", async () => {
    restoreToolbar();
    const steps: unknown[] = [];
    const stop = subscribeMockStream((step) => steps.push(step));
    const panel = await openToolbar();
    await userEvent.click(
      within(panel).getByRole("button", { name: "Stream dropped" }),
    );
    expect(steps).toEqual([{ kind: "drop" }]);
    stop();
  });

  it("lists the errors lib/errors reported", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    expect(within(panel).getByText("No errors reported.")).toBeInTheDocument();
    act(() => {
      reportError(new Error("Sample failure"));
    });
    expect(within(panel).getByText("Sample failure")).toBeInTheDocument();
  });
});
// Tests the toolbar: nothing before restore, its toggle and panel, choices through the kit Select, a live event, the error list.
