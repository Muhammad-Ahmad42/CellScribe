export type RowControl = "change" | "name";

function shown(element: HTMLElement): boolean {
  return element.getClientRects().length > 0;
}

function find(id: string, control: RowControl): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(
    `[data-access-row="${CSS.escape(id)}"] [data-access-control="${control}"]`,
  );
  const list = [...all];
  return list.find(shown) ?? list[0] ?? null;
}

export function focusRow(id: string, control: RowControl, frames = 10): void {
  requestAnimationFrame(() => {
    const target = find(id, control);
    if (target) target.focus();
    else if (frames > 1) focusRow(id, control, frames - 1);
  });
}

export function focusAfterRemoval(
  ids: readonly string[],
  removed: string,
  fallback: () => void,
): void {
  const at = ids.indexOf(removed);
  const next = ids[at + 1] ?? ids[at - 1];
  if (next && at >= 0) focusRow(next, "change");
  else requestAnimationFrame(fallback);
}
// Focus on I2's rows (I2 §12): a row's "Change role" or name, in the table or the cards, whichever shows; after a removal, its neighbour.
