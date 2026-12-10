import { zonedDay } from "@/lib/format";
import { variantFor } from "@/lib/mock/controls";

import type {
  AuditEntry,
  AuditEntryPage,
  AuditFilters,
} from "../schemas/audit-schema";
import { AUDIT_NORTH } from "./audit-hashes";
import { exportedEvents } from "./audit-mock-state";
import { failAudit } from "./audit-problems";
import { AUDIT_RUN_LABEL, auditFixtures } from "./audit.fixtures";

const ZONE = "Asia/Riyadh";
const PAGE_SIZE = 50;
const RUN_PREFIX = "agent:";

const KIND_OF_ACTOR: Readonly<Record<string, string>> = {
  agent: "agent",
  people: "person",
  support: "support",
  system: "system",
};

function actorMatches(entry: AuditEntry, actor: string | undefined) {
  if (!actor) return true;
  const kind = entry.actor?.kind;
  const id = entry.actor?.id ?? null;
  if (KIND_OF_ACTOR[actor]) return kind === KIND_OF_ACTOR[actor];
  if (actor.startsWith(RUN_PREFIX)) {
    return kind === "agent" && id === actor.slice(RUN_PREFIX.length);
  }
  return kind !== "agent" && id === actor;
}

function matches(entry: AuditEntry, filters: AuditFilters) {
  const { kind, since, until } = filters;
  if (!actorMatches(entry, filters.actor)) return false;
  if (kind && entry.kind !== kind) return false;
  const day = zonedDay(entry.at, ZONE);
  return (!since || day >= since) && (!until || day <= until);
}

export function auditRowsFor(
  workspaceId: string,
  filters: AuditFilters,
): AuditEntry[] {
  if (workspaceId !== AUDIT_NORTH) failAudit("notFound");
  const long = variantFor("admin") === "auditLong";
  const base = long ? auditFixtures.long : auditFixtures.referenceMorning;
  return [...exportedEvents(), ...base].filter((each) =>
    matches(each, filters),
  );
}

function labelOf(actor: string | undefined, rows: readonly AuditEntry[]) {
  if (!actor || KIND_OF_ACTOR[actor]) return null;
  if (actor.startsWith(RUN_PREFIX)) return rows.length ? AUDIT_RUN_LABEL : null;
  return rows[0]?.actor?.label ?? null;
}

export function auditPageOf(
  workspaceId: string,
  filters: AuditFilters,
): AuditEntryPage {
  const rows = auditRowsFor(workspaceId, filters);
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  return structuredClone({
    data: rows.slice(from, to),
    total: rows.length,
    next_cursor: to < rows.length ? String(to) : null,
    actor_label: labelOf(filters.actor, rows),
  });
}
// Mock only: J14's list (J14 §6): the events filtered by actor, kind and days in the zone, newest first, paged by a numeric cursor.
