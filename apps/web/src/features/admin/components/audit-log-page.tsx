"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { useZoneClock } from "@/lib/reads";
import { fillTemplate } from "@/lib/format";
import { useMe } from "@/lib/session";

import { type AuditChainView, useAuditChain } from "../hooks/use-audit-chain";
import { useAuditEvents } from "../hooks/use-audit-events";
import { useAuditExport } from "../hooks/use-audit-export";
import { useAuditQuery } from "../hooks/use-audit-query";
import type { AuditWords } from "../lib/audit-words";
import { AuditChainBanner } from "./audit-chain-banner";
import { AuditChainCard } from "./audit-chain-card";
import { AuditEventSlot } from "./audit-event-slot";
import { AuditEventsPanel } from "./audit-events-panel";
import { ExportAuditButton } from "./export-audit-button";

export type AuditLogPageProps = {
  workspaceId: string;
  words: AuditWords;
  access: AccessWords;
};

function checkedLine(chain: AuditChainView, words: AuditWords): string {
  if (chain.arrived !== "unbroken") return "";
  const count = chain.chain?.last_check?.events_checked ?? 0;
  return fillTemplate(words.chain.done, { count });
}

export function AuditLogPage(props: AuditLogPageProps) {
  const { workspaceId, words, access } = props;
  const query = useAuditQuery();
  const events = useAuditEvents(workspaceId, query.filters);
  const chain = useAuditChain(workspaceId, words);
  const clock = useZoneClock(workspaceId);
  const meId = useMe()?.user.id ?? null;
  const list = events.resource.data;
  const total = list?.total ?? 0;
  const filters = query.filters;
  const exporter = useAuditExport({ workspaceId, filters, total, words });
  const { error } = events.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const context = { workspaceId, zone: clock.zone, meId, words };
  return (
    <>
      <PageHeader
        title={words.title}
        description={words.line}
        className="max-tablet:[&>div:last-child]:w-full"
        actions={
          <ExportAuditButton
            words={words}
            exporter={exporter}
            ready={list !== null}
            total={total}
          />
        }
      />
      <AuditChainBanner chain={chain} words={words} onShow={query.open} />
      <AuditChainCard {...{ chain, words, access, clock, meId }} />
      <AuditEventsPanel
        {...{ words, access, clock, query, events, context }}
        heard={exporter.heard || checkedLine(chain, words)}
      />
      <AuditEventSlot
        {...{ workspaceId, words, access, context }}
        seq={query.event}
        onClose={query.close}
        onShowOnly={query.showOnly}
      />
    </>
  );
}
// J14 Audit log (J14 §4): the header and export, the broken-chain banner, the chain card, the events and an event's drawer; A8 in place.
