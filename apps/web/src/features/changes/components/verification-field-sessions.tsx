"use client";

import { hrefFor } from "@/lib/navigation";

import type { FieldResult } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationGatedLink } from "./verification-gated-link";

type VerificationFieldSessionsProps = {
  workspaceId: string;
  field: FieldResult;
  sessions: string;
  words: VerificationWords;
};

export function VerificationFieldSessions(
  props: VerificationFieldSessionsProps,
) {
  const { workspaceId, field, sessions, words } = props;
  const open = (id: string, label: string) => (
    <VerificationGatedLink
      kind="tertiary"
      size="sm"
      aria-label={label}
      workspaceId={workspaceId}
      capability="field_sessions.read"
      href={hrefFor("field.session", { workspaceId, sessionId: id })}
      words={words}
    >
      {words.field.openSession}
    </VerificationGatedLink>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-secondary text-text-muted tabular-nums">
        {sessions}
      </span>
      {open(field.before_session.id, words.field.openBefore)}
      {open(field.after_session.id, words.field.openAfter)}
    </div>
  );
}
// The two field sessions behind the results (D10 §8): a Mist line naming both and an Open session link for each, to K14.
