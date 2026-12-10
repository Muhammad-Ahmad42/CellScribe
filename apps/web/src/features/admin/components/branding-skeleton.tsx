import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import type { BrandingWords } from "../lib/branding-words";

const FIELDS = ["name", "logo"] as const;

export function BrandingSkeleton({ words }: { words: BrandingWords }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <Card asChild padding="screen">
        <section aria-label={words.card.title} className="flex flex-col gap-4">
          <h2 className="text-card-heading">{words.card.title}</h2>
          {FIELDS.map((field) => (
            <div key={field} className="flex flex-col gap-field">
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-control w-full rounded-sm" />
            </div>
          ))}
        </section>
      </Card>
      <Card asChild padding="none" className="overflow-hidden">
        <section aria-label={words.preview.title}>
          <div className="border-b border-border px-card-inline py-4">
            <h2 className="text-card-heading">{words.preview.title}</h2>
          </div>
          <div className="flex items-center gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
            <Skeleton className="h-control w-1/5 rounded-sm" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </section>
      </Card>
      <span className="sr-only" role="status">
        {words.loading}
      </span>
    </div>
  );
}
// J20 while the branding loads (J20 §8): two fields as label and 40-high blocks, and the preview's head as a block and two lines.
