const SELECTED = '[role="tab"][aria-selected="true"]';

export function keepTabInView(root: HTMLElement | null) {
  const tab = root?.querySelector<HTMLElement>(SELECTED);
  const list = tab?.closest<HTMLElement>('[role="tablist"]');
  if (!tab || !list || list.scrollWidth <= list.clientWidth) return;
  const shown = list.getBoundingClientRect();
  const own = tab.getBoundingClientRect();
  if (own.left < shown.left) list.scrollLeft -= shown.left - own.left;
  if (own.right > shown.right) list.scrollLeft += own.right - shown.right;
}
// Scrolls a tab list sideways, and nothing else, until its selected tab is whole (E7 §10).
