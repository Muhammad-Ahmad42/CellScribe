import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { RolesWords } from "../lib/roles-words";

const ROWS = Array.from({ length: 10 }, (_, index) => index);

export function RolesTableSkeleton({ words }: { words: RolesWords }) {
  return (
    <Card padding="none" aria-busy="true" className="overflow-hidden">
      <VisuallyHidden>{words.loading}</VisuallyHidden>
      <div
        aria-hidden="true"
        className="border-b border-border bg-table-head px-3 py-table-head text-label text-text-muted"
      >
        {words.permission}
      </div>
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center border-b border-border px-3 last:border-b-0"
        >
          <Skeleton className="h-3 w-3/5" />
        </div>
      ))}
    </Card>
  );
}
// J4's table while it loads (J4 §8): its header row and ten 48-high rows in skeleton, busy, with its label for screen readers.
