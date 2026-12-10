import { Chip } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatShortDay } from "@/lib/format";
import type { Resource } from "@/lib/store";

import type { AskWords } from "../lib/ask-words";
import type { IssueLabel } from "../schemas/question";

type IssueContextChipProps = {
  label: Resource<IssueLabel>;
  words: AskWords["chip"];
  onRemove: () => void;
};

export function IssueContextChip({
  label,
  words,
  onRemove,
}: IssueContextChipProps) {
  const issue = label.data;
  if (!issue && label.status !== "error") {
    return (
      <span className="inline-flex items-center gap-2">
        <Skeleton className="h-control-sm w-1/2 rounded-full" />
        <VisuallyHidden>{words.loading}</VisuallyHidden>
      </span>
    );
  }
  const text = issue
    ? fillTemplate(words.label, {
        cellName: issue.cell.name,
        kpiName: issue.kpi.name,
        day: formatShortDay(issue.day),
      })
    : words.failed;
  return (
    <span className="flex">
      <Chip
        active
        removeLabel={words.remove}
        onRemove={onRemove}
        aria-pressed={undefined}
      >
        {text}
      </Chip>
    </span>
  );
}
// The issue chip (D11 §4, §8): "About {cell} · {KPI} · {day}", a small skeleton while its label loads, and its remove button.
