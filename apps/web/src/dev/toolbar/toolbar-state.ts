import { createStore } from "zustand";

import { followMockClock } from "@/lib/clock/mocks";
import { type MockControls, setMockControls } from "@/lib/mock/controls";

import {
  clearChoices,
  readChoices,
  saveChoices,
  type StoredChoices,
} from "./toolbar-storage";

export interface ToolbarView {
  hidden: boolean;
  open: boolean;
}

export const toolbarView = createStore<ToolbarView>()(() => ({
  hidden: true,
  open: false,
}));

type Reload = () => void;

const reloadPage: Reload = () => window.location.reload();

export const SHOW_PARAMETER = "toolbar";

const askedToShow = () =>
  new URLSearchParams(window.location.search).get(SHOW_PARAMETER) === "show";

export function restoreToolbar(): void {
  if (typeof window === "undefined") return;
  const { hidden = false, open = false, ...controls } = readChoices();
  const restored: Partial<MockControls> = controls;
  setMockControls(restored);
  followMockClock();
  const shown = askedToShow();
  if (shown && hidden) saveChoices({ hidden: false });
  toolbarView.setState({ hidden: hidden && !shown, open });
}

export function chooseAndReload(
  change: StoredChoices,
  reload: Reload = reloadPage,
) {
  saveChoices(change);
  reload();
}

export function resetAndReload(reload: Reload = reloadPage) {
  clearChoices();
  reload();
}

export function setToolbarView(change: Partial<ToolbarView>) {
  toolbarView.setState(change);
  saveChoices(change);
}
// The toolbar's state: its view, restored with the mock controls before any store loads (?toolbar=show unhides it); a choice reloads.
