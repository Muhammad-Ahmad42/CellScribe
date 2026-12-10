import { now } from "@/lib/clock";
import { playedMockEvents } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { EmailListItem } from "../schemas/emails-schema";
import { emailsFor } from "./emails.fixtures";
import { failEmails } from "./emails-problems";

const FINISH = "reply.updated";

const mock = { seen: 0, finished: new Map<string, string>() };

function sync() {
  const events = playedMockEvents(FINISH);
  for (const { resource_id } of events.slice(mock.seen)) {
    if (resource_id)
      mock.finished.set(resource_id, new Date(now()).toISOString());
  }
  mock.seen = events.length;
}

function finished(item: EmailListItem): EmailListItem {
  const at = mock.finished.get(item.id);
  if (item.state !== "processing" || !at) return item;
  const detail = { ...item.state_detail, step: null, code: "on_its_own", at };
  return {
    ...item,
    state: "sent",
    state_detail: { ...detail },
  } as EmailListItem;
}

export function mockEmails(workspaceId: string): EmailListItem[] {
  const member = mockMember(workspaceId) ?? failEmails("notFound");
  if (workspaceId !== NORTH.id) failEmails("notFound");
  if (!member.can("threads.read")) failEmails("forbidden");
  sync();
  const flags = {
    p1Tickets: member.flagOn("p1_tickets"),
    externalSends: member.flagOn("external_sends"),
  };
  return emailsFor(flags).map(finished);
}

export function resetMockEmails() {
  mock.seen = playedMockEvents(FINISH).length;
  mock.finished.clear();
}
// Mock only: North's emails as the person may read them, V1 items with their flags, a processing email finished by a live event.
