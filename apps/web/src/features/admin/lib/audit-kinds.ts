import { auditKindValues } from "@cellscribe/contracts";

import type { AuditKind } from "../schemas/audit-schema";

export const AUDIT_KINDS: readonly AuditKind[] = auditKindValues;

export const WHO_VALUES = [
  "anyone",
  "people",
  "agent",
  "system",
  "support",
] as const;

export type WhoValue = (typeof WHO_VALUES)[number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RUN_PREFIX = "agent:";

export const isAuditKind = (value: string): value is AuditKind =>
  AUDIT_KINDS.some((kind) => kind === value);

export const isWho = (value: string): value is WhoValue =>
  WHO_VALUES.some((each) => each === value);

export function isOneActor(value: string): boolean {
  const id = value.startsWith(RUN_PREFIX)
    ? value.slice(RUN_PREFIX.length)
    : value;
  return UUID.test(id);
}

export function isAuditActor(value: string): boolean {
  return (isWho(value) && value !== "anyone") || isOneActor(value);
}

export function actorFilterOf(kind: string, id: string | null): string | null {
  if (kind === "system" || id === null) return "system";
  return kind === "agent" ? `${RUN_PREFIX}${id}` : id;
}
// J14's kinds in order, the "Who" choices (J14 §4.2) and the actor values the address accepts (02b §3: agent and agent:{runId}).
