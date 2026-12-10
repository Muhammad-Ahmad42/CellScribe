import { Skeleton } from "@/components/ui/skeleton";

export function IssuePreviewSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-card-loose">
      <div className="flex items-end justify-between">
        <Skeleton className="h-8 w-1/4" />
        <Skeleton className="h-pill w-1/5 rounded-full" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
}
// O16 loading (O16 §8): a figure block and a pill, two fact rows and two evidence lines, marked busy.
