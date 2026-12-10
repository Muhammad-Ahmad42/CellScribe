import { CardHead } from "@/components/ui/card-head";
import { Icon } from "@/components/ui/icon";
import { clockGlyph } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralTemplate } from "@/lib/format";

import type { HomeApprovalWords } from "../lib/approval-words";

type WaitingForYouHeadProps = {
  id: string;
  words: HomeApprovalWords["home"];
  count: number | null;
};

export function WaitingForYouHead({
  id,
  words,
  count,
}: WaitingForYouHeadProps) {
  return (
    <CardHead
      id={id}
      title={
        <span className="flex items-center gap-2">
          <Icon glyph={clockGlyph} size="lg" />
          {words.title}
        </span>
      }
    >
      {count === null ? (
        <Skeleton className="h-6 w-6" />
      ) : (
        <span className="inline-grid h-control-sm min-w-control-sm place-items-center rounded-control-sm bg-primary-soft px-2 text-head-count text-primary-text tabular-nums">
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">
            {pluralTemplate(words.countName, count)}
          </span>
        </span>
      )}
    </CardHead>
  );
}
// The card's head (D1 §4.2, §12): "Waiting for you" and its count, read "Waiting for you, 1 item" or "3 items".
