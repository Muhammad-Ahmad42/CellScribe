"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { displayName, type ZoneClock } from "@/lib/format";

import { metaText } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";
import { ComplianceStatePill } from "./compliance-state-pill";
import { ReportZoneLine } from "./report-zone-line";

type ComplianceSummaryCardProps = {
  pack: CompliancePack;
  clock: ZoneClock;
  words: ComplianceWords;
};

export function ComplianceSummaryCard({
  pack,
  clock,
  words,
}: ComplianceSummaryCardProps) {
  const headingId = useId();
  const { summary } = words;
  const recipients = pack.recipients
    .map((each) => displayName(each.label))
    .join(", ");
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <article aria-labelledby={headingId}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={headingId} className="text-card-heading font-semibold">
            {displayName(pack.label)}
          </h2>
          <ComplianceStatePill state={pack.state} words={words} />
        </div>
        <p className="text-meta text-text-muted tabular-nums">
          <ReportZoneLine
            clock={clock}
            tip={summary.zoneTip}
            hidden={summary.zoneHidden}
          >
            {metaText(pack, clock.zone, words)}
          </ReportZoneLine>
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-secondary">
          <dt className="text-text-muted">{summary.to}</dt>
          <dd>{recipients}</dd>
          <dt className="text-text-muted">{summary.approver}</dt>
          <dd>
            {pack.approver_label
              ? displayName(pack.approver_label)
              : summary.noApprover}
          </dd>
        </dl>
      </article>
    </Card>
  );
}
// G3's Pack card (G3 §4): the label and state pill, the meta line naming its zone, who it goes to and who approves it.
