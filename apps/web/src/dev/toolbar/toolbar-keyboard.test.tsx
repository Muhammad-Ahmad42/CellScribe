import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { restoreToolbar, toolbarView } from "./toolbar-state";
import { TOOLBAR_STORAGE_KEY, writeChoices } from "./toolbar-storage";
import {
  openToolbar,
  renderToolbar,
  resetToolbarWorld,
  toggleButton,
} from "./toolbar-test-kit";

const stored = () => window.sessionStorage.getItem(TOOLBAR_STORAGE_KEY) ?? "";

beforeEach(resetToolbarWorld);

afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

describe("the toolbar by keyboard (06 §13)", () => {
  it("closes its panel on Escape and returns focus to the toggle", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    within(panel).getByRole("button", { name: "Stream dropped" }).focus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("region")).toBeNull();
    expect(toggleButton()).toHaveFocus();
    expect(toggleButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("lets Escape close an open Select first, keeping the panel", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    await userEvent.click(within(panel).getByLabelText("Release"));
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(
      screen.getByRole("region", { name: "Development toolbar" }),
    ).toBeInTheDocument();
  });

  it("moves focus to main when hidden from its button, and keeps the choice", async () => {
    restoreToolbar();
    const panel = await openToolbar();
    await userEvent.click(
      within(panel).getByRole("button", { name: "Hide the toolbar" }),
    );
    expect(
      screen.queryByRole("button", { name: "Development toolbar" }),
    ).toBeNull();
    expect(screen.getByRole("main")).toHaveFocus();
    expect(stored()).toContain('"hidden":true');
  });

  it("hides and shows again with Alt+Shift+D", async () => {
    restoreToolbar();
    renderToolbar();
    toggleButton().focus();
    await userEvent.keyboard("{Alt>}{Shift>}D{/Shift}{/Alt}");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("main")).toHaveFocus();
    await userEvent.keyboard("{Alt>}{Shift>}D{/Shift}{/Alt}");
    expect(toggleButton()).toBeInTheDocument();
  });

  it("comes back with ?toolbar=show in the address, for touch devices", () => {
    writeChoices({ hidden: true });
    window.history.replaceState(null, "", "/data?toolbar=show");
    restoreToolbar();
    expect(toolbarView.getState().hidden).toBe(false);
    expect(stored()).toContain('"hidden":false');
  });
});
// Tests the toolbar's keyboard and focus: Escape closes it to its toggle, hiding moves focus to main, the shortcut and ?toolbar=show.
