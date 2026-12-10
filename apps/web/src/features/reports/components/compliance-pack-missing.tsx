import { Card } from "@/components/ui/card";

import type { ComplianceWords } from "../lib/compliance-words";

export function CompliancePackMissing({ words }: { words: ComplianceWords }) {
  return (
    <Card padding="screen" className="flex flex-col gap-1">
      <h2 className="text-card-heading font-semibold">
        {words.notFound.title}
      </h2>
      <p className="text-secondary text-text-muted">{words.notFound.line}</p>
    </Card>
  );
}
// G3's main column for a pack that no longer exists (G3 §8): what happened and where to go next.
