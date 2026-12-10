import { Skeleton } from "@/components/ui/skeleton";

const LINES = ["subject", "meta", "reason"];
const CHECKS = ["a", "b", "c", "d"];

export function HeldPanelSkeleton() {
  return (
    <div className="flex flex-col gap-card-loose" aria-busy="true">
      {LINES.map((key) => (
        <Skeleton key={key} className="h-icon-lg w-full" />
      ))}
      <div className="flex flex-wrap gap-2">
        {CHECKS.map((key) => (
          <Skeleton key={key} className="h-pill w-12 rounded-full" />
        ))}
      </div>
    </div>
  );
}
// The panel while it loads (F7 §8): a line of 20, one of 16, one of 14 and four pills of 24, aria-busy.
