import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { now } from "@/lib/clock";
import { clockFixtures } from "@/lib/clock/mocks";
import {
  DEFAULT_CONTROLS,
  getMockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { WARNING_SECONDS } from "@/lib/session";

import { bringSessionEndClose, endSessionNow } from "./session-end";
import {
  chooseAndReload,
  resetAndReload,
  restoreToolbar,
  setToolbarView,
  toolbarView,
} from "./toolbar-state";
import {
  readChoices,
  TOOLBAR_STORAGE_KEY,
  writeChoices,
} from "./toolbar-storage";

const stored = () =>
  JSON.parse(window.sessionStorage.getItem(TOOLBAR_STORAGE_KEY) ?? "{}");

beforeEach(() => {
  window.sessionStorage.clear();
  setMockControls(DEFAULT_CONTROLS);
  toolbarView.setState(toolbarView.getInitialState());
});

afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  vi.useRealTimers();
});

describe("the toolbar's stored choices (06 §13)", () => {
  it("restores every stored choice into the mock controls", () => {
    writeChoices({
      scenario: "slow",
      overrides: { approvals: "error" },
      variants: { account: "none" },
      rolePreset: "engineer",
      release: "mvp",
    });
    restoreToolbar();
    expect(getMockControls()).toMatchObject({
      scenario: "slow",
      overrides: { approvals: "error" },
      variants: { account: "none" },
      rolePreset: "engineer",
      release: "mvp",
    });
  });

  it("keeps the defaults when nothing or nonsense is stored", () => {
    window.sessionStorage.setItem(TOOLBAR_STORAGE_KEY, "{not json");
    restoreToolbar();
    expect(getMockControls()).toEqual(DEFAULT_CONTROLS);
    window.sessionStorage.setItem(
      TOOLBAR_STORAGE_KEY,
      JSON.stringify({ scenario: "chaos" }),
    );
    expect(readChoices()).toEqual({});
  });

  it("starts the clock at the stored clock and runs on", () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse("2026-11-21T09:00:00Z"));
    writeChoices({ clock: "referenceMorning" });
    restoreToolbar();
    expect(now()).toBe(Date.parse(clockFixtures.referenceMorning));
    vi.advanceTimersByTime(1000);
    expect(now()).toBe(Date.parse(clockFixtures.referenceMorning) + 1000);
    setMockControls({ clock: null });
  });

  it("shows the toolbar after a restore unless the stored choice hides it", () => {
    expect(toolbarView.getState().hidden).toBe(true);
    restoreToolbar();
    expect(toolbarView.getState().hidden).toBe(false);
    writeChoices({ hidden: true, open: true });
    restoreToolbar();
    expect(toolbarView.getState()).toEqual({ hidden: true, open: true });
  });

  it("saves a choice beside the others, then reloads", () => {
    writeChoices({ rolePreset: "viewer" });
    const reload = vi.fn();
    chooseAndReload({ scenario: "empty" }, reload);
    expect(stored()).toEqual({ rolePreset: "viewer", scenario: "empty" });
    expect(reload).toHaveBeenCalledOnce();
  });

  it("forgets every choice on reset", () => {
    writeChoices({ rolePreset: "viewer", hidden: true });
    const reload = vi.fn();
    resetAndReload(reload);
    expect(window.sessionStorage.getItem(TOOLBAR_STORAGE_KEY)).toBeNull();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("keeps its view choices with no reload", () => {
    setToolbarView({ open: true });
    expect(toolbarView.getState().open).toBe(true);
    expect(stored()).toEqual({ open: true });
  });
});

describe("the toolbar's session actions (O14)", () => {
  it("brings the end inside the warning, again on a second press", () => {
    bringSessionEndClose();
    expect(getMockControls().sessionEndsInSeconds).toBe(WARNING_SECONDS);
    bringSessionEndClose();
    expect(getMockControls().sessionEndsInSeconds).toBe(WARNING_SECONDS - 1);
  });

  it("ends the session now", () => {
    endSessionNow();
    expect(getMockControls().sessionEndsInSeconds).toBe(0);
  });
});
// Tests the toolbar's state: restore before loads, the clock, the view, saving with a reload, reset, and the session actions.
