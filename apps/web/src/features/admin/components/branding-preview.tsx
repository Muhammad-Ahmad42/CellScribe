import { useId } from "react";

import { Card } from "@/components/ui/card";
import { ReportBrandHead } from "@/components/ui/report-brand-head";
import type { ZoneClock } from "@/lib/format";

import type { BrandingWords } from "../lib/branding-words";

type BrandingPreviewProps = {
  name: string;
  logoSrc: string | null;
  unsaved: boolean;
  clock: ZoneClock;
  words: BrandingWords["preview"];
};

export function BrandingPreview(props: BrandingPreviewProps) {
  const { name, logoSrc, unsaved, clock, words } = props;
  const id = useId();
  return (
    <Card asChild padding="none" className="overflow-hidden">
      <section aria-labelledby={id}>
        <div className="flex flex-col gap-1 border-b border-border px-card-inline py-4">
          <h2 id={id} className="text-card-heading">
            {words.title}
          </h2>
          <p className="text-meta text-text-muted">{words.hint}</p>
          {unsaved ? (
            <p className="text-meta text-text-muted">{words.unsaved}</p>
          ) : null}
        </div>
        <ReportBrandHead
          name={name}
          logoSrc={logoSrc ?? undefined}
          clock={clock}
          times={words.times}
        />
      </section>
    </Card>
  );
}
// J20's report preview (J20 §4, P84): G2's report head with the name and logo as typed and chosen, and the unsaved line.
