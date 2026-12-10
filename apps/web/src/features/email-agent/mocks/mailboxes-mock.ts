import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { MailboxPage } from "../schemas/mailbox-schema";
import { EMAILS_SOURCE, failEmails } from "./emails-problems";
import { mailboxesFixtures } from "./mailboxes.fixtures";

export function mockMailboxes(workspaceId: string): MailboxPage {
  const member = mockMember(workspaceId) ?? failEmails("notFound");
  if (workspaceId !== NORTH.id) failEmails("notFound");
  if (!member.can("threads.read")) failEmails("forbidden");
  const variant = variantFor(EMAILS_SOURCE);
  if (variant === "mailboxDisconnected") return mailboxesFixtures.disconnected;
  if (variant === "mailboxNone") return mailboxesFixtures.none;
  if (variant === "mailboxPaused") return mailboxesFixtures.paused;
  if (scenarioFor(EMAILS_SOURCE) === "empty") return mailboxesFixtures.noMail;
  return mailboxesFixtures.connected;
}
// Mock only: North's mailboxes as the person may read them (404 elsewhere, 403 without threads.read), in the state the variant names.
