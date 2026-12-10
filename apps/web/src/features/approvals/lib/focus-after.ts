import type { Approval } from "../schemas/approval-schema";

const titleId = (id: string) => `approval-title-${id}`;

export function neighbourOf(items: readonly Approval[], leaving: string) {
  const index = items.findIndex(({ id }) => id === leaving);
  if (index < 0) return null;
  return items[index + 1]?.id ?? items[index - 1]?.id ?? null;
}

export function neighbourInPage(leaving: string): string | null {
  const titles = [
    ...document.querySelectorAll<HTMLElement>('[id^="approval-title-"]'),
  ].map(({ id }) => id.replace("approval-title-", ""));
  const index = titles.indexOf(leaving);
  if (index < 0) return null;
  return titles[index + 1] ?? titles[index - 1] ?? null;
}

export function focusAfterLeaving(neighbour: string | null) {
  requestAnimationFrame(() => {
    const title = neighbour
      ? document.getElementById(titleId(neighbour))
      : null;
    const tab = document.querySelector<HTMLElement>(
      '[role="tab"][aria-selected="true"]',
    );
    (title ?? tab)?.focus();
  });
}
// Where focus goes once a decided item leaves (E7 §9, §12): the next card's title, else the previous one's, else the selected tab.
