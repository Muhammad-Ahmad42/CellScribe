import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { displayName } from "@/lib/format";

import type { LicenceWords } from "../lib/licence-words";
import type { Licence } from "../schemas/licence-schema";
import { DeploymentLine } from "./deployment-line";

type LicenceFeaturesCardProps = { licence: Licence; words: LicenceWords };

export function LicenceFeaturesCard({
  licence,
  words,
}: LicenceFeaturesCardProps) {
  const { features } = words;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={features.title}>
        <CardHead title={features.title} />
        <dl className="flex flex-col">
          {licence.features.map((feature) => (
            <DeploymentLine
              key={feature.id}
              item={displayName(feature.label)}
              value={features.included}
            />
          ))}
        </dl>
      </section>
    </Card>
  );
}
// J19's Features card (J19 §4): one rule row for each feature the file includes, "Included"; the labels come from outside.
