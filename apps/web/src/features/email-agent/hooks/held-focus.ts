export const HELD_HEADING_ID = "held-heading";

export const heldSubjectId = (id: string) => `held-subject-${id}`;

export const heldLabelId = (id: string) => `held-label-${id}`;

export function neighbourOf(
  items: readonly { id: string }[],
  id: string,
): string | null {
  const at = items.findIndex((item) => item.id === id);
  if (at < 0) return null;
  return (items[at + 1] ?? items[at - 1])?.id ?? null;
}

export function focusHeld(id: string | null) {
  requestAnimationFrame(() => {
    const target =
      (id ? document.getElementById(heldSubjectId(id)) : null) ??
      document.getElementById(HELD_HEADING_ID);
    target?.focus();
  });
}
// Where focus goes after a held email leaves the list (F7 §7): the next card's subject, else the previous one's, else the list's heading.
