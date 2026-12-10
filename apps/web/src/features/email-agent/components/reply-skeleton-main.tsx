import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const EMAIL = ["w-full", "w-full", "w-1/2"];
const DRAFT = ["w-1/4", "w-full", "w-3/4", "w-1/2"];
const PILLS = ["allowlist", "authenticated", "attachments"];

const line = (width: string, index: number) => (
  <Skeleton key={index} className={`h-icon-sm ${width}`} />
);

const pair = (
  <span className="flex grow flex-col gap-2">
    <Skeleton className="h-3 w-1/4" />
    <Skeleton className="h-3 w-1/3" />
  </span>
);

export function ReplySkeletonMain() {
  return (
    <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
      <Card padding="screen" aria-busy="true" className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-avatar rounded-full" />
          {pair}
        </div>
        <Skeleton className="h-4 w-1/2" />
        {EMAIL.map(line)}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {PILLS.map((pill) => (
            <Skeleton key={pill} className="h-pill w-1/6 rounded-full" />
          ))}
        </div>
      </Card>
      <Card
        tone="accent"
        padding="screen"
        aria-busy="true"
        className="flex flex-col gap-card-loose"
      >
        <div className="flex items-center justify-between gap-2">
          {pair}
          <Skeleton className="h-pill w-1/6 rounded-full" />
        </div>
        <div className="border-b border-border pb-3">{pair}</div>
        <div className="flex flex-col gap-6">
          {[...DRAFT, ...DRAFT].map(line)}
        </div>
        <Skeleton className="h-control w-full rounded-md" />
      </Card>
    </div>
  );
}
// F5's main column in skeleton (F5 §8): the email's circle, lines and pills, then the draft's head, two lines, eight lines and its actions.
