const ACTION = "a, button";

export function focusAfterRow(
  listId: string,
  key: string,
  fallback: () => HTMLElement | null | undefined,
) {
  const list = document.getElementById(listId);
  const items = [
    ...(list?.querySelectorAll<HTMLElement>("li[data-row]") ?? []),
  ];
  const index = items.findIndex((item) => item.dataset.row === key);
  const target = [items[index + 1], items[index - 1]]
    .map((item) => item?.querySelector<HTMLElement>(ACTION))
    .find(Boolean);
  (target ?? fallback())?.focus();
}
// Where focus goes when an upload row goes (E3 §12, O11 §12): the next row's action, else the one before, else the list's fallback.
