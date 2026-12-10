"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { rotateCwGlyph } from "@/components/ui/icons";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

import {
  useAuditAnnouncement,
  useAuditMoreToast,
} from "../hooks/use-audit-announcement";
import type { AuditEventsView } from "../hooks/use-audit-events";
import type { AuditQueryView } from "../hooks/use-audit-query";
import { type AuditViewContext, rowOf } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import { AuditEventsBody } from "./audit-events-body";
import { AuditFilters } from "./audit-filters";

type AuditEventsPanelProps = {
  words: AuditWords;
  access: AccessWords;
  clock: ZoneClock;
  query: AuditQueryView;
  events: AuditEventsView;
  context: AuditViewContext;
  heard: string;
};

export function AuditEventsPanel(props: AuditEventsPanelProps) {
  const { words, access, clock, query, events, context } = props;
  const titleId = useId();
  const list = events.resource.data;
  const rows = (list?.items ?? []).map((item) => rowOf(item, context));
  const filterHeard = useAuditAnnouncement(
    list?.total ?? null,
    events.key,
    words,
  );
  useAuditMoreToast(events.more.error, words, events.showMore);
  const hint = fillTemplate(words.events.hint, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  return (
    <Card
      asChild
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={events.resource.status === "loading" || undefined}
    >
      <section aria-labelledby={titleId}>
        <div className="flex flex-col gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <span className="flex flex-col">
              <h2 id={titleId} className="text-card-heading">
                {words.events.heading}
              </h2>
              <span className="text-meta text-text-muted">{hint}</span>
            </span>
            <Button size="sm" icon={rotateCwGlyph} onClick={events.retry}>
              {words.events.refresh}
            </Button>
          </div>
          <AuditFilters
            words={words}
            query={query}
            actorLabel={list?.actorLabel ?? null}
          />
        </div>
        <AuditEventsBody
          {...{ words, access, events, rows }}
          zone={clock.zone}
          filtered={query.filtered}
          onClear={query.clear}
          onOpen={query.open}
        />
        <p role="status" className="sr-only">
          {props.heard || filterHeard}
        </p>
      </section>
    </Card>
  );
}
// J14's events frame (J14 §4): the title, zone hint and Refresh, the filters, the body, and the one polite line for filters and exports.
