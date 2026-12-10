import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { FileFormatsWords } from "../lib/file-formats-words";
import { ColumnMappingSkeleton } from "./column-mapping-skeleton";

const FORMULA_ROWS = Array.from({ length: 6 }, (_, index) => index);

export function FileFormatsSkeleton({ words }: { words: FileFormatsWords }) {
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      <div aria-busy="true" className="flex flex-col gap-page-region">
        <VisuallyHidden>{words.loading}</VisuallyHidden>
        <Card padding="none" className="flex flex-col overflow-hidden">
          <div
            aria-hidden="true"
            className="flex gap-4 border-b border-border ps-card-inline pe-4 pt-3 pb-3"
          >
            <Skeleton className="h-4 w-1/6" />
            <Skeleton className="h-4 w-1/12" />
          </div>
          <ColumnMappingSkeleton />
        </Card>
        <Card
          padding="none"
          aria-hidden="true"
          className="flex flex-col overflow-hidden"
        >
          {FORMULA_ROWS.map((row) => (
            <div
              key={row}
              className="flex h-table-row items-center gap-4 border-b border-border ps-card-inline pe-4"
            >
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-control w-1/3" />
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
// J8 while its first read runs (J8 §8): the header, the tab row, the toolbar's lines, eight rows and the formulas' six, marked busy.
