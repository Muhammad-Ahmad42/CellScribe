import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";

import { lineText } from "../lib/overview-view";
import type { OverviewWords } from "../lib/overview-words";

type OverviewLineProps = {
  words: OverviewWords;
  line: { date: string; count: string };
  loading: boolean;
};

export function OverviewLine({ words, line, loading }: OverviewLineProps) {
  if (!loading) return lineText(words, line);
  return (
    <span className="inline-flex items-center gap-1">
      {fillTemplate(words.line, { date: line.date, count: "" })}
      <Skeleton className="h-3 w-12" />
    </span>
  );
}
// F1's day line (F1 §8): the date and its count, or the date and a skeleton while the count loads.
