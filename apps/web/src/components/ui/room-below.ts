const LIST = "--spacing-select-list";

export function roomBelow(trigger: HTMLElement | null): void {
  if (!trigger) return;
  const list = getComputedStyle(trigger).getPropertyValue(LIST);
  const wanted = Number.parseFloat(list) / 2;
  const { bottom } = trigger.getBoundingClientRect();
  if (window.innerHeight - bottom >= wanted) return;
  trigger.scrollIntoView({ block: "center", behavior: "instant" });
}
// Scrolls a trigger to the middle of the window when less than half a list's height is left under it, so a list kept below has room.
