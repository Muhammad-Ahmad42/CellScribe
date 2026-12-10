import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const RECIPIENTS = ["from", "to", "cc"];
const STEPS = ["drafted", "checked", "waiting", "send"];
const FIGURES = ["one", "two", "three", "four", "five", "six"];

const part = (key: string, rows: ReactNode) => (
  <Card
    key={key}
    padding="side"
    aria-busy="true"
    className="flex flex-col gap-3"
  >
    <Skeleton className="h-4 w-1/3" />
    {rows}
  </Card>
);

const recipient = (row: string) => (
  <Skeleton key={row} className="h-icon-lg w-3/4" />
);

const step = (row: string) => (
  <div key={row} className="flex items-center gap-timeline-step">
    <Skeleton className="size-timeline-dot rounded-full" />
    <span className="flex grow flex-col gap-2">
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-3 w-3/4" />
    </span>
  </div>
);

const figure = (row: string) => (
  <div key={row} className="flex flex-col gap-stack-tight">
    <Skeleton className="h-icon-lg w-full" />
    <Skeleton className="h-pill w-1/2" />
  </div>
);

export function ReplySkeletonAside() {
  return (
    <div className="flex min-w-0 grow basis-review-side flex-col gap-4 wide:max-w-review-side-wide">
      {part("recipients", RECIPIENTS.map(recipient))}
      {part("release", STEPS.map(step))}
      {part("figures", FIGURES.map(figure))}
    </div>
  );
}
// F5's aside in skeleton (F5 §8): three 20 rows, four steps of a 20 circle and two lines, and six figures of a 20 line and a 24 block.
