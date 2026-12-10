import { PageHeader } from "@/components/layout/page-header";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { DeploymentWords } from "../lib/deployment-words";
import { DeploymentCardSkeleton } from "./deployment-card-skeleton";

export function DeploymentSkeleton({ words }: { words: DeploymentWords }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      <VisuallyHidden>{words.loading}</VisuallyHidden>
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-split-main flex-col gap-page-region">
          <DeploymentCardSkeleton rows={4} />
          <DeploymentCardSkeleton rows={3} />
        </div>
        <DeploymentCardSkeleton rows={2} side />
      </div>
    </div>
  );
}
// J17 while it loads (J17 §8): the real title and line, then the three cards in skeleton in the page's own layout, busy.
