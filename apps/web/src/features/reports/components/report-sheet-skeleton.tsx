import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function ReportSheetSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-2 px-card-inline py-4">
      {ROWS.map((key) => (
        <Skeleton key={key} className="h-table-row w-full" />
      ))}
    </div>
  );
}
// A sheet's first page while it loads (G2 §8): eight rows of table height in the panel, the rest of the page staying.
