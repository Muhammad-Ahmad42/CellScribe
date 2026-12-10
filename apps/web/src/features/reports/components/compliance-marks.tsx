"use client";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { useCan } from "@/lib/session";
import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";

import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";

type ComplianceMarksProps = {
  pack: CompliancePack;
  clock: ZoneClock;
  words: ComplianceWords;
  changed: boolean;
  onRefresh: () => void;
};

export function ComplianceMarks(props: ComplianceMarksProps) {
  const { pack, clock, words, changed, onRefresh } = props;
  const { banners: b } = words;
  const canEdit = useCan("compliance_packs.edit");
  const canDecide = useCan("approvals.decide.compliance_pack");
  const { partial, stale } = pack;
  return (
    <>
      {canEdit || canDecide ? null : (
        <ViewOnlyBanner lead={b.viewOnlyLead}>{b.viewOnly}</ViewOnlyBanner>
      )}
      {changed ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
          <strong className="font-semibold">{b.changedLead}</strong> {b.changed}
        </Banner>
      ) : null}
      {partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">
            {fillTemplate(b.partialLead, {
              received: partial.files_loaded,
              expected: partial.files_expected,
            })}
          </strong>{" "}
          {b.partial}
        </Banner>
      ) : null}
      {stale ? (
        <StaleBanner lead={b.staleLead}>
          {fillTemplate(b.stale, {
            date: formatInstantDay(stale.last_file_at, clock.zone),
            time: formatClock(stale.last_file_at, clock.zone),
            usual: stale.usual_at ?? "",
          })}{" "}
          <Button size="sm" onClick={onRefresh}>
            {b.refresh}
          </Button>
        </StaleBanner>
      ) : null}
    </>
  );
}
// The banners over a pack (G3 §8): view only, changed since opened, partial data and stale data with Refresh.
