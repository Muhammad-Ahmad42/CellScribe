import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { SkeletonField } from "./skeleton-field";

type AuthSkeletonProps = { label: string; fields: number };

export function AuthSkeleton({ label, fields }: AuthSkeletonProps) {
  return (
    <Card
      role="status"
      aria-busy="true"
      className="flex w-full max-w-sign-in-card flex-col gap-sign-in-card-gap rounded-sign-in-card p-8"
    >
      <VisuallyHidden>{label}</VisuallyHidden>
      <div className="flex flex-col items-center gap-2">
        <Skeleton className="h-6 w-3/5" />
        <Skeleton className="h-4 w-4/5" />
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: fields }, (_, index) => (
          <SkeletonField key={index} />
        ))}
        <Skeleton className="h-control-touch w-full rounded-md" />
      </div>
    </Card>
  );
}
// The loading form of A2, A3 and A5 (A2 §4): bars for the title and line, the field blocks and a button block, in the card's layout.
