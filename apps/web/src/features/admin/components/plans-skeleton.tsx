import { PageHeader } from "@/components/layout/page-header";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { PlansWords } from "../lib/plans-words";
import { PlansCardSkeleton } from "./plans-card-skeleton";

export function PlansSkeleton({ words }: { words: PlansWords }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      <VisuallyHidden>{words.loading}</VisuallyHidden>
      <PlansCardSkeleton title={words.plan.title} rows={5} />
      <PlansCardSkeleton title={words.limits.title} rows={3} />
      <PlansCardSkeleton title={words.usage.title} rows={3} />
      <PlansCardSkeleton title={words.payment.title} rows={2} />
      <PlansCardSkeleton title={words.invoices.title} rows={3} />
    </div>
  );
}
// J18 while it loads (J18 §8): the real title and line, then the five cards in skeleton in the page's own layout, busy.
