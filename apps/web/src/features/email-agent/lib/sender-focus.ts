import type { SenderEntry } from "../schemas/sender-entry-schema";

export const REMOVE_MARK = "data-sender-remove";
export const PATTERN_MARK = "data-sender-pattern";

function visible(selector: string): HTMLElement | null {
  const found = document.querySelectorAll<HTMLElement>(selector);
  return [...found].find((element) => element.offsetParent !== null) ?? null;
}

export function focusAfterRemoving(
  entries: readonly SenderEntry[],
  entry: SenderEntry,
): () => void {
  const at = entries.findIndex(({ id }) => id === entry.id);
  const next = entries[at + 1] ?? entries[at - 1];
  return () =>
    requestAnimationFrame(() => {
      const target = next ? visible(`[${REMOVE_MARK}="${next.id}"]`) : null;
      (target ?? visible(`[${PATTERN_MARK}]`))?.focus();
    });
}

export function focusPatternField(): void {
  visible(`[${PATTERN_MARK}]`)?.focus();
}
// Where focus goes on the allowlist (J10 §7): after a removal to the next row's Remove, else the address field.
