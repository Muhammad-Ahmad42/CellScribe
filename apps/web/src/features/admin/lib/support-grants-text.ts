import {
  displayName,
  fillTemplate,
  formatInstantDay,
  zonedDay,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { SupportGrant } from "../schemas/support-grants-schema";
import {
  type Clock,
  clockText,
  dayTimeText,
  longDayText,
} from "./service-health-text";
import type { ServiceHealthWords } from "./service-health-words";

type Words = ServiceHealthWords;

export const granteeName = (grant: SupportGrant) =>
  displayName(grant.grantee.display_name);

export function grantedLine(
  grant: SupportGrant,
  clock: Clock,
  words: Words,
  meId: string | null,
) {
  const { support } = words;
  const name =
    grant.granted_by.id === meId
      ? support.you
      : displayName(grant.granted_by.name);
  const used = grant.last_used_at;
  return fillTemplate(support.grantedBy, {
    name,
    date: longDayText(grant.starts_at, clock),
    time: clockText(grant.starts_at, clock),
    lastUse: used
      ? fillTemplate(support.lastUsed, { time: clockText(used, clock) })
      : support.notUsed,
  });
}

export const untilText = (grant: SupportGrant, clock: Clock, words: Words) =>
  dayTimeText(grant.ends_at, clock, words.support.until);

export const untilParts = (grant: SupportGrant | undefined, clock: Clock) => ({
  day: grant ? formatInstantDay(grant.ends_at, clock.zone) : "",
  time: grant ? clockText(grant.ends_at, clock) : "",
});

export function endedText(
  grant: SupportGrant,
  words: Words,
  meId: string | null,
) {
  const by = grant.revoked_by;
  if (grant.state !== "ended" || !by) return words.past.expired;
  const name = by.id === meId ? words.support.you : displayName(by.name);
  return fillTemplate(words.past.endedBy, { name });
}

export const lastMoment = (grant: SupportGrant) =>
  grant.revoked_at ?? grant.ends_at;

export function auditHref(
  workspaceId: string,
  grant: SupportGrant,
  clock: Clock,
) {
  return hrefFor(
    "settings.auditLog",
    { workspaceId },
    {
      actor: grant.grantee.id,
      since: zonedDay(grant.starts_at, clock.zone),
      until: zonedDay(lastMoment(grant), clock.zone),
    },
  );
}

export function withheldReason(grant: SupportGrant, action: string) {
  return grant.withheld_actions.find((each) => each.action === action)?.reason;
}
// J21's grant lines (J21 §8): granted by whom and when, the last use, the end, how it ended, and the audit log filtered to it.
