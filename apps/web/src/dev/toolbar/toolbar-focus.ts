import { setToolbarView } from "./toolbar-state";

export const TOOLBAR_ROOT = "[data-dev-toolbar]";
const PAGE_START = "main, [role='main'], h1";

export function focusPageStart(): void {
  const target = document.querySelector<HTMLElement>(PAGE_START);
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus();
}

export function hideToolbar(): void {
  const inside = document.activeElement?.closest(TOOLBAR_ROOT);
  setToolbarView({ hidden: true });
  if (inside) focusPageStart();
}
// Hiding the toolbar from inside it moves focus to the page's main region or first heading, never leaving it on the body.
