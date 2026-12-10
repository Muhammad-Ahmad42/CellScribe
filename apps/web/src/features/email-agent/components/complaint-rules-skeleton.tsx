import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { RULES_SIDE } from "./complaint-rules-card";

const ROWS = [0, 1, 2, 3];

export function ComplaintRulesSkeleton() {
  return (
    <Card
      padding="screen"
      aria-busy="true"
      className={`${RULES_SIDE} flex flex-col gap-card-tight`}
    >
      <Skeleton className="h-6 w-2/3" />
      {ROWS.map((row) => (
        <Skeleton key={row} className="h-control w-full" />
      ))}
    </Card>
  );
}
// The side card while it loads (F8 §8): its title and four rule rows as blocks.
