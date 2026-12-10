import { displayName, fillTemplate, formatInstantDay } from "@/lib/format";
import { targetHref } from "@/lib/navigation";

import type {
  AuditActor,
  AuditEntry,
  AuditTarget,
} from "../schemas/audit-schema";
import type { AuditWords } from "./audit-words";

export type AuditTargetView =
  | { kind: "none" }
  | { kind: "text"; label: string }
  | { kind: "link"; label: string; href: string };

export interface AuditRowView {
  id: string;
  seq: number | null;
  at: string;
  when: string;
  who: string;
  sub: string | null;
  label: string;
  target: AuditTargetView;
}

export interface AuditViewContext {
  workspaceId: string;
  zone: string;
  meId: string | null;
  words: AuditWords;
}

const seconds = new Map<string, Intl.DateTimeFormat>();

export function clockWithSeconds(at: string, zone: string): string {
  let held = seconds.get(zone);
  if (!held) {
    held = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    seconds.set(zone, held);
  }
  return held.format(Date.parse(at));
}

export function whoOf(
  actor: AuditActor | undefined,
  context: AuditViewContext,
) {
  const { words, meId } = context;
  if (!actor) return { who: words.row.dash, sub: null };
  const mine =
    actor.kind === "person" && actor.id !== null && actor.id === meId;
  const who = mine ? words.actor.you : displayName(actor.label);
  if (actor.kind === "agent") return { who, sub: words.actor.agent };
  if (actor.kind === "system") return { who, sub: words.actor.system };
  if (actor.kind === "person") return { who, sub: null };
  const team = actor.team_label ? displayName(actor.team_label) : null;
  const sub = team
    ? fillTemplate(words.actor.support, { team })
    : words.actor.supportNoTeam;
  return { who, sub };
}

export function targetOf(
  target: AuditTarget | null | undefined,
  workspaceId: string,
): AuditTargetView {
  if (!target) return { kind: "none" };
  const label = displayName(target.label);
  const href = target.nav ? targetHref(target.nav, workspaceId) : null;
  return href ? { kind: "link", label, href } : { kind: "text", label };
}

export function rowOf(entry: AuditEntry, context: AuditViewContext) {
  const { zone, workspaceId } = context;
  const day = formatInstantDay(entry.at, zone);
  return {
    id: entry.id,
    seq: entry.seq ?? null,
    at: entry.at,
    when: `${day} · ${clockWithSeconds(entry.at, zone)}`,
    ...whoOf(entry.actor, context),
    label: displayName(entry.label),
    target: targetOf(entry.target, workspaceId),
  } satisfies AuditRowView;
}
// J14's rows as the table and cards show them (J14 §4.1): the time to the second in the zone, who with its kind, what, and the target.
