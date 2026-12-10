import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { ReplySkeletonAside } from "./reply-skeleton-aside";
import { ReplySkeletonMain } from "./reply-skeleton-main";

export function ReplySkeleton({ label }: { label: string }) {
  return (
    <>
      <VisuallyHidden>{label}</VisuallyHidden>
      <div aria-busy="true" className="flex flex-col gap-2">
        <div data-crumbs="" className="flex h-icon-lg items-center">
          <Skeleton className="h-3 w-1/4" />
        </div>
        <div className="flex flex-col gap-stack-tight">
          <Skeleton className="h-source-link w-1/3" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-pill w-1/12 rounded-full max-tablet:w-1/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      </div>
      <div aria-busy="true">
        <Skeleton className="h-control-touch w-full rounded-md" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <ReplySkeletonMain />
        <ReplySkeletonAside />
      </div>
    </>
  );
}
// F5 while the reply loads (F5 §8): the crumbs, a 28 title, a 24 pill and a line, the 44 banner, then the two columns, each part busy.
