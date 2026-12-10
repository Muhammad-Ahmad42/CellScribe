import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["first", "second", "third", "fourth", "fifth", "sixth"];

export function EpisodeCellsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-2 px-card-inline pb-4">
      {ROWS.map((row) => (
        <Skeleton key={row} className="h-12 w-full" />
      ))}
    </div>
  );
}
// D3's cells while they load (D3 §8): six rows of 48 in the table's frame, busy for assistive technology.
