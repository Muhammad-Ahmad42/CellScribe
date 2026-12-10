"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { RejectWords } from "@/lib/approvals";
import type { ZoneClock } from "@/lib/format";

import { useCompliancePack } from "../hooks/use-compliance-pack";
import { useCoverNoteEditor } from "../hooks/use-cover-note-editor";
import { usePackDecide } from "../hooks/use-pack-decide";
import { usePackSubmit } from "../hooks/use-pack-submit";
import type { ComplianceWords } from "../lib/compliance-words";
import { ComplianceCellsCard } from "./compliance-cells-card";
import { ComplianceKpiCard } from "./compliance-kpi-card";
import { ComplianceMainSkeleton } from "./compliance-main-skeleton";
import { ComplianceMarks } from "./compliance-marks";
import { ComplianceNoteCard } from "./compliance-note-card";
import { CompliancePackMissing } from "./compliance-pack-missing";
import { CompliancePackReject } from "./compliance-pack-reject";
import { CompliancePackSend } from "./compliance-pack-send";
import { ComplianceStateBanner } from "./compliance-state-banner";
import { ComplianceSummaryCard } from "./compliance-summary-card";

export type CompliancePackViewProps = {
  workspaceId: string;
  packId: string;
  kpi: number | null;
  words: ComplianceWords;
  access: AccessWords;
  reject: RejectWords;
  clock: ZoneClock;
  announce: (message: string) => void;
  onKpi: (slot: number) => void;
};

export function CompliancePackView(props: CompliancePackViewProps) {
  const { workspaceId, packId, kpi, words, access, reject, clock } = props;
  const base = { workspaceId, words, access, announce: props.announce };
  const loaded = useCompliancePack(workspaceId, packId, words, props.announce);
  const { store, resource, markOwn } = loaded;
  const editor = useCoverNoteEditor({ store, ...base });
  const submit = usePackSubmit({ store, markOwn, ...base });
  const decide = usePackDecide({
    store,
    markOwn,
    banner: submit.banner,
    ...base,
  });
  const pack = resource.data;
  if (resource.error?.status === 404)
    return <CompliancePackMissing words={words} />;
  if (resource.error && !pack)
    return (
      <PartError
        title={words.errors.pack}
        error={resource.error}
        access={access}
        onRetry={loaded.retry}
      />
    );
  if (!pack) return <ComplianceMainSkeleton />;
  return (
    <section aria-label={pack.label} className="flex min-w-0 flex-col gap-4">
      <ComplianceMarks
        pack={pack}
        clock={clock}
        words={words}
        changed={decide.changed}
        onRefresh={loaded.retry}
      />
      <ComplianceStateBanner
        pack={pack}
        zone={clock.zone}
        words={words}
        focusRef={submit.banner}
      />
      <ComplianceSummaryCard pack={pack} clock={clock} words={words} />
      {pack.kpis.length ? (
        <>
          <ComplianceKpiCard kpis={pack.kpis} words={words} />
          <ComplianceCellsCard
            workspaceId={workspaceId}
            packId={pack.id}
            kpis={pack.kpis}
            kpi={kpi}
            words={words}
            access={access}
            onKpi={props.onKpi}
          />
          <ComplianceNoteCard
            pack={pack}
            words={words}
            editor={editor}
            busy={submit.busy}
            onSubmit={submit.submit}
            onApprove={decide.openSend}
            onReject={decide.openReject}
          />
        </>
      ) : null}
      <CompliancePackSend
        opening={decide.sending}
        reject={reject}
        decide={decide.approve}
        onClose={decide.closeSend}
      />
      <CompliancePackReject
        pack={decide.rejecting ? pack : null}
        words={words}
        reject={reject}
        decide={decide.decide}
        onClose={decide.closeReject}
      />
    </section>
  );
}
// G3's main column for one pack (G3 §4): banners, the Pack, KPI, Cells and Cover note cards, and O6 and O7 over them.
