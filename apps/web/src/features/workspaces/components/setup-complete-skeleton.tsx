import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import { SetupCompleteHeader } from "./setup-complete-header";

type SetupCompleteSkeletonProps = {
  workspaceId: string;
  words: SetupChecklistWords;
};

const CARDS = ["mailbox", "schedule", "report"];
const LINE = "inline-block h-3 w-full align-middle";

export function SetupCompleteSkeleton(props: SetupCompleteSkeletonProps) {
  return (
    <>
      <SetupCompleteHeader
        {...props}
        meta={<Skeleton className={LINE} />}
        optionalOpen={false}
      />
      <div aria-busy="true">
        <VisuallyHidden role="status">
          {props.words.complete.loading}
        </VisuallyHidden>
        <div aria-hidden="true" className="grid grid-fit-stat-grid gap-4">
          {CARDS.map((card) => (
            <Card
              key={card}
              padding="compact"
              className="flex flex-col gap-stack-tight"
            >
              <div className="flex h-4 items-center">
                <Skeleton className="h-3 w-1/4" />
              </div>
              <Skeleton className="h-6 w-3/5" />
              <div className="flex h-icon-lg items-center">
                <Skeleton className="h-3 w-4/5" />
              </div>
              <div className="h-icon-lg" />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
// B7 while its code or data arrives (B7 §8): the header over a line's block, and three cards with lines of 12, 24 and 12.
