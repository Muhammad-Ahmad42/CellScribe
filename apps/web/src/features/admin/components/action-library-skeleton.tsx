import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const CARDS = ["first", "second", "third"];
const ROWS = ["one", "two"];

export function ActionLibrarySkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <VisuallyHidden>{label}</VisuallyHidden>
      <div className="flex gap-2">
        <Skeleton className="h-control-sm w-1/6" />
        <Skeleton className="h-control-sm w-1/6" />
        <Skeleton className="h-control-sm w-1/6" />
      </div>
      {CARDS.map((card) => (
        <Card key={card} padding="screen" className="flex flex-col gap-3">
          <Skeleton className="h-icon-sm w-1/3" />
          {ROWS.map((row) => (
            <div key={row} className="flex flex-col gap-1">
              <Skeleton className="h-icon-sm w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}
// J13's loading state (J13 §8): the chip row, then three cause cards, each a title line and two rows of two lines.
