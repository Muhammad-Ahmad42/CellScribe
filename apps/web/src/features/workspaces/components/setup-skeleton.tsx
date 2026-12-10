import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type SetupSkeletonProps = {
  label: string;
  kind: "welcome" | "form";
  fields?: number;
};

const range = (length: number) => Array.from({ length }, (_, index) => index);

const head = (
  <div className="flex flex-col items-center gap-sign-in-head">
    <Skeleton className="size-logo-lg" />
    <Skeleton className="h-6 w-3/5" />
    <Skeleton className="h-3 w-4/5" />
  </div>
);

const steps = (
  <div className="flex flex-col gap-timeline">
    {range(3).map((step) => (
      <div key={step} className="flex flex-col gap-1">
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-3 w-4/5" />
      </div>
    ))}
  </div>
);

const fieldsOf = (count: number) => (
  <div className="flex flex-col gap-4">
    {range(count).map((field) => (
      <div key={field} className="flex flex-col gap-field">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-control-touch w-full rounded-sm" />
      </div>
    ))}
  </div>
);

export function SetupSkeleton({ label, kind, fields = 3 }: SetupSkeletonProps) {
  return (
    <Card
      role="status"
      aria-busy="true"
      aria-label={label}
      className="flex w-full max-w-sign-in-card flex-col gap-sign-in-card-gap rounded-sign-in-card p-8"
    >
      <VisuallyHidden>{label}</VisuallyHidden>
      {head}
      {kind === "welcome" ? steps : fieldsOf(fields)}
      <Skeleton className="h-control-touch w-full rounded-md" />
    </Card>
  );
}
// The loading form of B1 to B3 (B1 §8, B2 §8, B3 §8): the head, the steps or the fields, and the button, in the card's own layout.
