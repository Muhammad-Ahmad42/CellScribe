import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { Invitation } from "../schemas/invitation-schema";
import type { PageWords } from "./page-words";

export function dateText(
  words: PageWords["dates"],
  invitation: Invitation,
  zone: string,
): string {
  const day = (instant: string) => formatInstantDayWithYear(instant, zone);
  const { state, accepted_at, revoked_at, expires_at } = invitation;
  if (state === "joined" && accepted_at) {
    const time = formatClock(accepted_at, zone);
    return fillTemplate(words.joined, { date: day(accepted_at), time });
  }
  if (state === "withdrawn" && revoked_at) {
    return fillTemplate(words.withdrawn, { date: day(revoked_at) });
  }
  const template = state === "expired" ? words.expired : words.expires;
  return fillTemplate(template, { date: day(expires_at) });
}

export const roleLine = (words: PageWords, invitation: Invitation): string =>
  fillTemplate(words.rowLine, {
    role: invitation.role,
    workspace: invitation.workspace_name,
  });
// B6's row texts in the workspace's zone (B6 §6): "Expires 25 Nov 2026", "Joined 18 Nov 2026 · 11:20", and the phone card's role line.
