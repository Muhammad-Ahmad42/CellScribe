import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import { MailboxSkeleton } from "./mailbox-skeleton";
import { SetupCardsSkeleton } from "./setup-cards-skeleton";
import { WorkspaceMailboxCard } from "./workspace-mailbox-card";

const LINE = "inline-block h-3 w-1/2 max-w-sign-in-card align-middle";
const BUTTON = "h-control w-conf-bar-lg max-tablet:w-full";

export function SetupChecklistSkeleton({
  words,
}: {
  words: SetupChecklistWords;
}) {
  return (
    <>
      <PageHeader
        title={words.checklist.title}
        description={<Skeleton className={LINE} />}
        actions={<Skeleton className={BUTTON} />}
        className="[&>div:first-child]:grow max-tablet:[&>div:last-child]:w-full"
      />
      <div
        aria-busy="true"
        className="flex flex-wrap items-start gap-page-region"
      >
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3">
          <VisuallyHidden role="status">
            {words.checklist.loading}
          </VisuallyHidden>
          <SetupCardsSkeleton />
        </div>
        <WorkspaceMailboxCard words={words.mailbox} busy>
          <MailboxSkeleton />
        </WorkspaceMailboxCard>
      </div>
    </>
  );
}
// B5 while its code or data arrives (B5 §8): the title over a line's block, six step cards and the side card in skeleton.
