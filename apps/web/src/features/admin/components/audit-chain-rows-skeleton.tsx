import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["last", "kept", "text", "archived"] as const;

export function AuditChainRowsSkeleton() {
  return (
    <div className="flex flex-col">
      {ROWS.map((row) => (
        <span
          key={row}
          className="flex justify-between gap-3 border-t border-border py-rule-row first:border-t-0"
        >
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-3 w-2/5" />
        </span>
      ))}
    </div>
  );
}
// The chain card's four rule rows in skeleton while the chain loads (J14 §8).
