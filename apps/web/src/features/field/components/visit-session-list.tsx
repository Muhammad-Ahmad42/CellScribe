"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { checkGlyph, rotateCwGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate, formatClock } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { sessionRange } from "../lib/visits-view";
import type { VisitsWords } from "../lib/visits-words";
import type { Visit } from "../schemas/visits-schema";

type VisitSessionListProps = {
  visit: Visit;
  workspaceId: string;
  zone: string;
  words: VisitsWords;
  id: string;
};

export function VisitSessionList(props: VisitSessionListProps) {
  const { visit, workspaceId, zone, words, id } = props;
  const may = useCan("field_sessions.read");
  const { sessions: text } = words;
  const label = fillTemplate(text.list, { code: visit.site.code });
  return (
    <ul
      id={id}
      aria-label={label}
      className="m-0 flex list-none flex-col gap-2 p-0"
    >
      {visit.sessions.map((session) => {
        const synced = session.upload === "complete";
        const start = formatClock(session.started_at, zone);
        const last = fillTemplate(text.last, {
          time: formatClock(session.last_received_at, zone),
        });
        return (
          <li
            key={session.id}
            className="flex min-h-table-row-compact flex-wrap items-center gap-3"
          >
            <span className="tabular-nums">
              {sessionRange(session, visit.test_plan.name, zone, words)}
            </span>
            <Pill
              tone={synced ? "success" : "neutral"}
              icon={synced ? checkGlyph : rotateCwGlyph}
            >
              {synced ? text.pillSynced : text.pillArriving}
            </Pill>
            <span className="text-meta text-text-muted tabular-nums">
              {last}
            </span>
            {may ? (
              <Button asChild kind="tertiary" size="sm">
                <Link
                  href={hrefFor("field.session", {
                    workspaceId,
                    sessionId: session.id,
                  })}
                  aria-label={fillTemplate(text.openName, {
                    start,
                    code: visit.site.code,
                  })}
                >
                  {text.open}
                </Link>
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
// A visit's sessions under its row (K13 §4, §8): each with its time range, Synced or Arriving, its last data, and "Open session" to K14.
