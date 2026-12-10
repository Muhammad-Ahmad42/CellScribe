import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";

import type { PageWords } from "../lib/page-words";
import { InvitationsSkeleton } from "./invitations-skeleton";

export function InvitationsPageSkeleton({ words }: { words: PageWords }) {
  return (
    <>
      <PageHeader
        title={words.title}
        description={<Skeleton className="h-3 w-3/5" />}
      />
      <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
        <InvitationsSkeleton label={words.loading} />
      </div>
    </>
  );
}
// B6 while its code arrives (B6 §8): the real title, the meta line and the table's five rows in skeleton.
