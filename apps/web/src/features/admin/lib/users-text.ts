import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  formatInstantDayWithYear,
} from "@/lib/format";

import type {
  EnrolledDevice,
  OrganisationInvitation,
  OrganisationUser,
} from "../schemas/users-schema";
import type { UsersPageWords } from "./users-words";

export function invitationDate(
  words: UsersPageWords["invitations"]["dates"],
  invitation: OrganisationInvitation,
  zone: string,
): string {
  const { state, accepted_at, revoked_at, expires_at, created_at } = invitation;
  const withYear = (instant: string) => formatInstantDayWithYear(instant, zone);
  const short = (instant: string) => formatInstantDay(instant, zone);
  if (state === "joined" && accepted_at) {
    const time = formatClock(accepted_at, zone);
    return fillTemplate(words.joined, { date: withYear(accepted_at), time });
  }
  if (state === "withdrawn" && revoked_at) {
    return fillTemplate(words.withdrawn, { date: withYear(revoked_at) });
  }
  if (state === "expired") {
    return fillTemplate(words.expired, { date: short(expires_at) });
  }
  return fillTemplate(words.waiting, {
    sent: short(created_at),
    expires: short(expires_at),
  });
}

export function deactivatedLine(
  words: UsersPageWords["people"],
  person: OrganisationUser,
  zone: string,
): string | null {
  const { deactivated_at, deactivated_by } = person;
  if (person.state !== "deactivated" || !deactivated_at || !deactivated_by) {
    return null;
  }
  return fillTemplate(words.deactivatedBy, {
    date: formatInstantDayWithYear(deactivated_at, zone),
    name: deactivated_by.name,
  });
}

export function deviceLine(
  words: UsersPageWords["deactivateDialog"],
  device: EnrolledDevice,
  zone: string,
): string {
  const { model, last_synced_at } = device;
  if (!last_synced_at) return fillTemplate(words.neverSynced, { model });
  return fillTemplate(words.synced, {
    model,
    date: formatInstantDayWithYear(last_synced_at, zone),
    time: formatClock(last_synced_at, zone),
  });
}

export const withheldReason = (
  item: { withheld_actions: { action: string; reason: string }[] },
  action: string,
): string | undefined =>
  item.withheld_actions.find((each) => each.action === action)?.reason;
// J3's row texts in its named zone: an invitation's dates, who deactivated a person, a phone's last sync, and a withheld reason.
