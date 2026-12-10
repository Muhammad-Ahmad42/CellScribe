"use client";

import type { ReactNode } from "react";

import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDay,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { SessionWords } from "../lib/session-words";
import type { SessionValidation } from "../schemas/field-session-schema";
import { SessionGatedLink } from "./session-gated-link";

type SessionValidationLinesProps = {
  workspaceId: string;
  validation: SessionValidation;
  zone: string;
  words: SessionWords;
};

function line(label: string, value: ReactNode) {
  return (
    <div key={label} className="flex flex-col gap-stack-tight">
      <dt className="text-meta text-text-muted">{label}</dt>
      <dd className="text-secondary">{value}</dd>
    </div>
  );
}

export function SessionValidationLines(props: SessionValidationLinesProps) {
  const { workspaceId, validation, zone, words } = props;
  const copy = words.validation;
  const { change, phase, other_session: other, verification } = validation;
  const here = phase === "before" ? copy.labels.before : copy.labels.after;
  const there = phase === "before" ? copy.labels.after : copy.labels.before;
  const otherValue = other ? (
    <span className="flex flex-col items-start">
      {fillTemplate(copy.sessionLine, {
        day: formatInstantDay(other.at, zone),
        name: displayName(other.by.name),
      })}
      <SessionGatedLink
        workspaceId={workspaceId}
        capability="field_sessions.read"
        flag="field"
        kind="tertiary"
        size="sm"
        className="-ms-3 self-start"
        href={hrefFor("field.session", { workspaceId, sessionId: other.id })}
        denied={words.actions.noSession}
      >
        {words.actions.openSession}
      </SessionGatedLink>
    </span>
  ) : (
    copy.noSession
  );
  const judged = verification?.decided_at;
  return (
    <dl className="flex flex-col gap-3">
      {line(
        copy.labels.change,
        fillTemplate(copy.changeLine, {
          ref: change.ticket_ref ?? words.dash,
          summary: displayName(change.summary),
        }),
      )}
      {line(copy.labels.this, here)}
      {line(there, otherValue)}
      {judged
        ? line(
            copy.labels.judged,
            fillTemplate(copy.judgedLine, {
              day: formatInstantDay(judged, zone),
              time: formatClock(judged, zone),
              zone,
            }),
          )
        : null}
    </dl>
  );
}
// The label and value lines of K14's validation card (K14 §8): the change, this session, the other phase's session, and when it was judged.
