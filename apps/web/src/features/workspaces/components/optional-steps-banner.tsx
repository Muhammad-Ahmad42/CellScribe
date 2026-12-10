import { infoGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { CompleteWords } from "../lib/setup-checklist-words";
import { PageBanner } from "./page-banner";

type OptionalStepsBannerProps = { count: number; words: CompleteWords };

export function OptionalStepsBanner({
  count,
  words,
}: OptionalStepsBannerProps) {
  return (
    <PageBanner
      icon={infoGlyph}
      lead={pluralTemplate(words.optionalLead, count)}
    >
      {pluralTemplate(words.optional, count)}
    </PageBanner>
  );
}
// B7's banner while optional steps are open (B7 §8): how many, and that they can wait.
