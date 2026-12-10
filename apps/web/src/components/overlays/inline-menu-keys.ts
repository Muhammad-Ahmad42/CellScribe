import type { KeyboardEvent } from "react";

const ITEMS = '[role^="menuitem"]:not([aria-disabled="true"])';

function target(key: string, at: number, count: number): number | undefined {
  if (key === "ArrowDown") return at < 0 ? 0 : (at + 1) % count;
  if (key === "ArrowUp") return at < 0 ? count - 1 : (at - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return undefined;
}

export function onInlineMenuKey(event: KeyboardEvent<HTMLElement>) {
  const items = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(ITEMS),
  );
  const active = event.target instanceof HTMLElement ? event.target : null;
  const at = active ? items.indexOf(active) : -1;
  if ((event.key === "Enter" || event.key === " ") && at >= 0) {
    event.preventDefault();
    items[at]?.click();
    return;
  }
  const next = items.length ? target(event.key, at, items.length) : undefined;
  if (next === undefined) return;
  event.preventDefault();
  items[next]?.focus();
}
// Keyboard use of a menu drawn in place: arrow keys, Home and End move between its items, and Enter or Space activates one.
