"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";
import { useZoneClock } from "@/lib/reads";

import { useFieldSession } from "../hooks/use-field-session";
import type { SessionWords } from "../lib/session-words";
import { FieldSessionView } from "./field-session-view";
import { SessionFailure } from "./session-failure";
import { SessionPageSkeleton } from "./session-page-skeleton";

export type FieldSessionPageProps = {
  workspaceId: string;
  sessionId: string;
  words: SessionWords;
  access: AccessWords;
};

export function FieldSessionPage(props: FieldSessionPageProps) {
  const { workspaceId, sessionId, words, access } = props;
  const read = useFieldSession(workspaceId, sessionId);
  const { zone } = useZoneClock(workspaceId);
  const { resource } = read;
  const session = resource.data;
  useDocumentTitle(
    session &&
      fillTemplate(words.documentTitle, {
        code: session.visit.site.code,
        day: formatShortDay(session.visit.day),
      }),
  );
  if (
    !session &&
    (resource.status === "error" || showsInPlace(resource.error))
  ) {
    return (
      <SessionFailure
        {...{ workspaceId, access }}
        page={words.page}
        title={words.error}
        error={resource.error}
        onRetry={read.retry}
      />
    );
  }
  if (!session) return <SessionPageSkeleton label={words.loading} />;
  return (
    <FieldSessionView {...{ workspaceId, session, zone, words, access }} />
  );
}
// K14 Field session (K14 §1 to §13): one session read in place of the route, its states, and the view once it has arrived.
