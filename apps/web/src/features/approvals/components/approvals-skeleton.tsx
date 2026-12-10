import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { ApprovalWords } from "../lib/approval-words";
import { ChipsSkeleton } from "./chips-skeleton";
import { RulesSkeleton } from "./rules-skeleton";
import { WaitingCardsSkeleton } from "./waiting-cards-skeleton";

export function ApprovalsSkeleton({ words }: { words: ApprovalWords }) {
  return (
    <>
      <PageHeader
        title={words.title}
        description={words.line}
        metaFigures="proportional"
        actions={<Skeleton className="h-pill w-12 rounded-full" />}
      />
      <div
        aria-busy="true"
        className="flex flex-wrap items-start gap-page-region"
      >
        <VisuallyHidden>{words.states.loading}</VisuallyHidden>
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <div className="flex h-control items-center gap-4 border-b border-border">
            <Skeleton className="h-3 w-1/5" />
            <Skeleton className="h-3 w-1/5" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <div className="flex flex-col gap-3">
            <ChipsSkeleton />
            <WaitingCardsSkeleton />
          </div>
        </div>
        <Card
          padding="screen"
          className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
        >
          <div className="flex flex-col gap-stack-text">
            <h2 className="text-card-heading">{words.rules.title}</h2>
            <span className="text-meta text-text-muted">
              {words.rules.line}
            </span>
          </div>
          <RulesSkeleton words={words.level} />
        </Card>
      </div>
    </>
  );
}
// E7 while its code arrives (E7 §8): the real title and line, the tabs' row, the chips and cards in skeleton, and the side card's.
