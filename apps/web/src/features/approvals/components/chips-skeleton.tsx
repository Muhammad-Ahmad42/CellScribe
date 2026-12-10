import { Skeleton } from "@/components/ui/skeleton";

const CHIPS = ["one", "two", "three", "four", "five"];

export function ChipsSkeleton() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {CHIPS.map((key) => (
        <Skeleton
          key={key}
          className="h-control-sm w-12 rounded-full max-tablet:w-1/3"
        />
      ))}
    </div>
  );
}
// E7's type chips while the summary loads (E7 §8): five blocks in the chips' shape, in as many rows as the chips take on a phone.
