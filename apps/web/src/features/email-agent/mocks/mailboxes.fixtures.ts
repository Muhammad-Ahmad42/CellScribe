import type { Mailbox, MailboxPage } from "../schemas/mailbox-schema";

const connected: Mailbox = {
  id: "019a6f30-2b3c-7d4e-8f5a-6b7c8d9e0f12",
  address: "kpi-reports@mail.cellscribe.example",
  kind: "routing",
  state: "connected",
  state_since: "2026-11-02T06:00:00Z",
  last_received_at: "2026-11-18T05:37:00Z",
};

const disconnected: Mailbox = {
  ...connected,
  state: "disconnected",
  state_since: "2026-11-18T02:40:00Z",
  last_received_at: "2026-11-18T02:31:00Z",
};

const paused: Mailbox = {
  ...connected,
  state: "paused",
  state_since: "2026-11-18T02:40:00Z",
};

const pageOf = (mailbox: Mailbox): MailboxPage => ({
  data: [mailbox],
  next_cursor: null,
});

export const mailboxesFixtures = {
  connected: pageOf(connected),
  disconnected: pageOf(disconnected),
  paused: pageOf(paused),
  none: { data: [], next_cursor: null } satisfies MailboxPage,
  noMail: pageOf({ ...connected, last_received_at: null }),
};
// Mock only: North's one hosted mailbox as the contract's examples give it, connected, disconnected at 05:40 local, and paused.
