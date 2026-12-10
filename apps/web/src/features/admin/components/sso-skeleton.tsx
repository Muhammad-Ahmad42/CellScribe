import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import type { SsoWords } from "../lib/sso-words";

const FIELDS = ["protocol", "address", "client"] as const;

export function SsoSkeleton({ words }: { words: SsoWords }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      <Card asChild padding="screen">
        <section
          aria-label={words.connection.title}
          className="flex flex-col gap-4"
        >
          <h2 className="text-card-heading">{words.connection.title}</h2>
          {FIELDS.map((field) => (
            <div key={field} className="flex flex-col gap-field">
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-control w-full rounded-sm" />
            </div>
          ))}
        </section>
      </Card>
      <Card asChild padding="screen">
        <section
          aria-label={words.mapping.title}
          className="flex flex-col gap-4"
        >
          <h2 className="text-card-heading">{words.mapping.title}</h2>
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-table-row w-full rounded-sm" />
        </section>
      </Card>
      <span className="sr-only" role="status">
        {words.loading}
      </span>
    </div>
  );
}
// J5 while the settings load (J5 §8): the title and line, then the two cards as blocks in the page's own layout.
