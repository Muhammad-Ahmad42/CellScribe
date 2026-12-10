const shown = (element: HTMLElement) => element.getClientRects().length > 0;

function pick(selector: string): HTMLElement | null {
  const list = [...document.querySelectorAll<HTMLElement>(selector)];
  return list.find(shown) ?? list[0] ?? null;
}

function focusWhenThere(selector: string, frames = 10): void {
  requestAnimationFrame(() => {
    const target = pick(selector);
    if (target) target.focus();
    else if (frames > 1) focusWhenThere(selector, frames - 1);
  });
}

export const focusIssue = () => focusWhenThere("[data-devices-issue]");

export const focusRevoke = (id: string) =>
  focusWhenThere(`[data-devices-revoke="${CSS.escape(id)}"]`);

export function focusAfterRevoke(ids: readonly string[], removed: string) {
  const at = ids.indexOf(removed);
  const next = ids[at + 1] ?? ids[at - 1];
  if (next && at >= 0) focusRevoke(next);
  else focusIssue();
}
// Focus on J16 (J16 §7, §12): back to "Issue a code" or a row's "Revoke", and after a revoke to the row beside it.
