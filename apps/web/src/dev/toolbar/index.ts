import { keepMockCreated } from "./created-storage";
import { DevToolbar } from "./dev-toolbar";
import { restoreToolbar } from "./toolbar-state";

export function startToolbar() {
  restoreToolbar();
  keepMockCreated();
  return { default: DevToolbar };
}

export { TOOLBAR_STORAGE_KEY } from "./toolbar-storage";
// The toolbar's entry for the root layout's loader: restores the stored choices and what the mock created, then hands over the toolbar.
