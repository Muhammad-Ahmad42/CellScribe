import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { UsersPageWords } from "../lib/users-words";

type UsersTabLabelProps = {
  words: UsersPageWords["tabs"];
  label: string;
  count: number | null;
  waiting: boolean;
};

export function UsersTabLabel(props: UsersTabLabelProps) {
  const { words, label, count, waiting } = props;
  if (waiting) {
    return (
      <span className="inline-flex items-center gap-2">
        {label}
        <Skeleton className="h-3 w-4" />
        <VisuallyHidden>{words.loading}</VisuallyHidden>
      </span>
    );
  }
  if (count === null) return label;
  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {fillTemplate(words.count, { label, count })}
      </span>
      <VisuallyHidden>
        {fillTemplate(words.countSpoken, { label, count })}
      </VisuallyHidden>
    </>
  );
}
// A J3 tab's label (J3 §4, §12): "People · 4" read as "People, 4", with a 16-wide skeleton for the count while it loads.
