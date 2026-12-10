"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useSessionRoute, useSessionSamples } from "../hooks/use-field-session";
import { useFieldSessionQuery } from "../hooks/use-field-session-query";
import { useSessionAnnounce } from "../hooks/use-session-announce";
import { useSessionExport } from "../hooks/use-session-export";
import { formatShortDay } from "@/lib/format";
import type { SessionWords } from "../lib/session-words";
import type { FieldSession } from "../schemas/field-session-schema";
import { SessionArrivingBanner } from "./session-arriving-banner";
import { SessionFactsCard } from "./session-facts-card";
import { SessionHeader } from "./session-header";
import { SessionMapCard } from "./session-map-card";
import { SessionResultsCard } from "./session-results-card";
import { SessionValidationCard } from "./session-validation-card";

export type FieldSessionViewProps = {
  workspaceId: string;
  session: FieldSession;
  zone: string;
  words: SessionWords;
  access: AccessWords;
};

export function FieldSessionView(props: FieldSessionViewProps) {
  const { workspaceId, session, zone, words, access } = props;
  const query = useFieldSessionQuery();
  const route = useSessionRoute(
    workspaceId,
    session.id,
    Boolean(session.route),
  );
  const samples = useSessionSamples(
    workspaceId,
    session.id,
    Boolean(session.route) && query.table,
  );
  const [line, say] = useSessionAnnounce({
    session,
    zone,
    words,
    table: query.table,
    point: query.point,
  });
  const download = useSessionExport({
    workspaceId,
    sessionId: session.id,
    code: session.visit.site.code,
    day: formatShortDay(session.visit.day),
    arriving: session.upload.state === "receiving",
    words,
    onHeard: say,
  });
  const map = {
    session,
    zone,
    words,
    access,
    table: query.table,
    selectedId: query.point,
    onPick: query.pick,
    route,
    samples,
  };
  return (
    <>
      <SessionHeader
        {...{ workspaceId, session, zone, words }}
        busy={download.busy}
        onDownload={download.run}
      />
      {session.upload.state === "receiving" ? (
        <SessionArrivingBanner {...{ session, zone, words }} />
      ) : null}
      <div className="grid grid-cols-1 items-start gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <SessionMapCard {...map} onTable={query.showTable} />
          <SessionResultsCard
            {...{ session, zone, words }}
            selectedId={query.point}
            onPick={query.pick}
          />
        </div>
        <aside
          aria-label={words.facts.title}
          className="flex min-w-0 flex-col gap-4"
        >
          {session.validation ? (
            <SessionValidationCard
              {...{ workspaceId, zone, words }}
              validation={session.validation}
            />
          ) : null}
          <SessionFactsCard {...{ session, zone, words }} />
        </aside>
      </div>
      <p role="status" className="sr-only">
        {line}
      </p>
    </>
  );
}
// K14's page body (K14 §4): the header, the arriving banner, the map and results in the main column, the verdict and facts beside it.
