import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  waitingTime,
} from "@/lib/format";

import type {
  ListChange,
  ListLastChange,
  ListRow,
} from "../schemas/recipient-list-admin-schema";
import type { RecipientListWords } from "./recipient-list-words";

export interface LineContext {
  words: RecipientListWords;
  zone: string;
  now: number;
  meId: string | null;
}

type Person = { id: string; name: string };

export const personName = (person: Person, { words, meId }: LineContext) =>
  person.id === meId ? words.you : displayName(person.name);

export function waitedFor(since: string, { words, now }: LineContext) {
  const { unit, count } = waitingTime(since, now);
  return fillTemplate(words.waiting[unit], { count });
}

export function memberLine(row: ListRow, context: LineContext): string {
  const { card } = context.words;
  const count = row.member_count ?? 0;
  const members =
    count === 1 ? card.memberOne : fillTemplate(card.memberOther, { count });
  const uses = row.used_by ?? [];
  const first = uses[0];
  const used = !first
    ? card.notUsed
    : uses.length === 1
      ? fillTemplate(card.usedBy, { first: displayName(first.label) })
      : fillTemplate(card.usedByMore, {
          first: displayName(first.label),
          count: uses.length - 1,
        });
  return `${members} · ${used}`;
}

export function approvedLine(
  last: ListLastChange | null | undefined,
  context: LineContext,
): string {
  const { card } = context.words;
  if (!last) return card.noChange;
  return fillTemplate(card.approvedBy, {
    name: personName(last.approved_by, context),
    date: formatInstantDayWithYear(last.applied_at, context.zone),
  });
}

export function lastChangedLine(
  last: ListLastChange,
  context: LineContext,
): string {
  return fillTemplate(context.words.drawer.lastChanged, {
    date: formatInstantDayWithYear(last.applied_at, context.zone),
    proposer: personName(last.proposed_by, context),
    approver: personName(last.approved_by, context),
  });
}

export function closedLine(change: ListChange, context: LineContext) {
  const { change: words } = context.words;
  const at = change.closed_at ?? change.requested_at;
  const time = formatClock(at, context.zone);
  const decider = change.approval.decided_by;
  if (change.state === "applied" && decider) {
    return fillTemplate(words.approved, {
      name: personName(decider, context),
      time,
    });
  }
  if (change.state === "rejected") {
    const name = decider ? personName(decider, context) : "";
    const reason = displayName(change.approval.reason_label ?? "");
    return fillTemplate(words.rejected, { name, time, reason });
  }
  if (change.state === "expired") {
    return fillTemplate(words.expired, {
      date: formatInstantDayWithYear(at, context.zone),
    });
  }
  if (change.state === "withdrawn") {
    return fillTemplate(words.withdrawn, {
      name: personName(change.proposed_by, context),
      time,
    });
  }
  return null;
}
// J11's lines (J11 §8): members and what uses a list, its last change, how long a change waits, and a decided change's line.
