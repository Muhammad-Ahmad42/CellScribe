import { createParser } from "nuqs";

import type { AuditFilters, AuditKind } from "../schemas/audit-schema";
import { isAuditActor, isAuditKind, isOneActor, isWho } from "./audit-kinds";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value: string) =>
  DAY.test(value) &&
  new Date(`${value}T12:00:00Z`).toISOString().startsWith(value);

const parseAsDay = createParser({
  parse: (value) => (isDay(value) ? value : null),
  serialize: (value) => value,
});

const parseAsActor = createParser({
  parse: (value) => (isAuditActor(value) ? value : null),
  serialize: (value) => value,
});

const parseAsKind = createParser<AuditKind>({
  parse: (value) => (isAuditKind(value) ? value : null),
  serialize: (value) => value,
});

const parseAsSeq = createParser<number>({
  parse: (value) => (/^\d{1,15}$/.test(value) ? Number(value) : null),
  serialize: (value) => String(value),
});

export const AUDIT_QUERY = {
  actor: parseAsActor,
  kind: parseAsKind,
  since: parseAsDay,
  until: parseAsDay,
};

export const AUDIT_EVENT_QUERY = { event: parseAsSeq };

export type AuditQuery = {
  actor: string | null;
  kind: AuditKind | null;
  since: string | null;
  until: string | null;
};

export function auditFiltersOf(query: AuditQuery, limit: number): AuditFilters {
  return {
    actor: query.actor ?? undefined,
    kind: query.kind ?? undefined,
    since: query.since ?? undefined,
    until: query.until ?? undefined,
    limit,
  };
}

export const whoOf = (actor: string | null) =>
  actor && isWho(actor) ? actor : "anyone";

export const oneActorOf = (actor: string | null) =>
  actor && isOneActor(actor) ? actor : null;
// J14's filters in the address (J14 §1, §6): actor, kind, since and until checked, an unknown value left out, and the event opened.
