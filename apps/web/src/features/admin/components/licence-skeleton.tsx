import { PageHeader } from "@/components/layout/page-header";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { LicenceWords } from "../lib/licence-words";
import { LicenceCardSkeleton } from "./licence-card-skeleton";

export function LicenceSkeleton({ words }: { words: LicenceWords }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      <VisuallyHidden>{words.loading}</VisuallyHidden>
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-split-main flex-col gap-page-region">
          <LicenceCardSkeleton />
          <LicenceCardSkeleton />
        </div>
        <LicenceCardSkeleton side />
      </div>
    </div>
  );
}
// J19 while it loads (J19 §8): the real title and line, then the cards in skeleton in the page's own layout, busy.
