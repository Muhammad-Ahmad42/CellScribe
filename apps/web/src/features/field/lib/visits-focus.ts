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

export const focusPlan = () => focusWhenThere("[data-visits-plan]");

export const focusKind = () =>
  focusWhenThere("[data-visits-form] [aria-pressed]");

export const focusVisit = (id: string) =>
  focusWhenThere(`[data-visit-assign="${CSS.escape(id)}"]`);

export const focusFirstInvalid = () =>
  focusWhenThere('[data-visits-form] [aria-invalid="true"]');
// Focus on K13 (K13 §7, §12): the form's first field, back to "Plan a visit", a moved row's action, and the first field in error.
