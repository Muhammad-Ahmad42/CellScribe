import { pluralTemplate } from "@/lib/format";

import type {
  Invitation,
  MembershipOptions,
} from "../schemas/invitation-schema";
import { type InviteValues, toRequest } from "../schemas/invite-people-schema";
import { type SendStore, sendInvitations } from "../store/invite-people-store";
import { bannerOf, rowProblemsOf, type SendBanner } from "./invite-flow";
import type { InviteWords } from "./invite-words";

export interface SendContext {
  organisationId: string;
  store: SendStore;
  words: InviteWords;
  options: MembershipOptions | null;
  setBusy(busy: boolean): void;
  setBanner(banner: SendBanner | null, seconds: number): void;
  setRow(row: number, field: string, message: string): void;
  focusInvalid(now: true): void;
  toast(message: string): void;
  dropDraft(): void;
  refreshAccess(): void;
  onSent(sent: Invitation[]): void;
}

export async function runSend(
  context: SendContext,
  values: InviteValues,
): Promise<void> {
  const { organisationId, store, words } = context;
  const body = toRequest(values);
  context.setBanner(null, 0);
  context.setBusy(true);
  const outcome = await sendInvitations(store, organisationId, body);
  context.setBusy(false);
  if (outcome.ok) {
    if (!outcome.data) return;
    const sent = outcome.data.data;
    context.dropDraft();
    context.toast(pluralTemplate(words.sent, sent.length));
    return context.onSent(sent);
  }
  const { error } = outcome;
  const rows = rowProblemsOf(error, body, context.options);
  for (const { row, field, message } of rows) {
    context.setRow(row, field, message);
  }
  if (rows.length) return context.focusInvalid(true);
  const failure = bannerOf(error, words);
  context.setBanner(failure, error.retryAfter ?? 0);
  if (failure.stop === "forbidden") context.refreshAccess();
}
// O12's send without React (O12 §7, §8): one request keyed by its body, then the toast and the close, the rows' errors, or a banner.
