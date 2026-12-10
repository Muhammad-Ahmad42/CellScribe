import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { infoGlyph } from "@/components/ui/icons";
import { RuleRow } from "@/components/ui/rule-row";

import type { VisitsWords } from "../lib/visits-words";

export function VisitsRulesCard({ words }: { words: VisitsWords }) {
  const { side } = words;
  const rows = Object.values(side.rules);
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby="visits-rules-title">
        <div className="flex flex-col gap-1">
          <h2 id="visits-rules-title" className="text-card-heading">
            {side.title}
          </h2>
          <p className="text-meta text-text-muted">{side.line}</p>
        </div>
        <dl className="m-0">
          {rows.map(([item, detail]) => (
            <RuleRow key={item} described item={item} approver={detail} />
          ))}
        </dl>
        <Banner tone="info" compact icon={infoGlyph}>
          {side.info}
        </Banner>
      </section>
    </Card>
  );
}
// "How field visits work" (K13 §4, §8): the plan to the results in four rule rows and a note about phones that lag.
