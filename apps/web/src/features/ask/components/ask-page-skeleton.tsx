import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function AskPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <Card padding="screen" className="flex flex-col gap-3">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-textarea-min w-full" />
            <Skeleton className="h-control w-1/5 self-end" />
          </Card>
          <Card padding="screen" className="flex flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
          </Card>
        </div>
        <Card
          padding="side"
          className="flex min-w-0 grow basis-detail-side flex-col gap-3 wide:max-w-detail-side-wide"
        >
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </Card>
      </div>
    </div>
  );
}
// D11's skeleton in its own layout (D11 §8): the header, the question card, the answer's place and the side card.
