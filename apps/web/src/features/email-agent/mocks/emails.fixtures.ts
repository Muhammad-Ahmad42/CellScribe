import type { EmailListItem } from "../schemas/emails-schema";
import { type EmailFlags, fixedRows } from "./emails-fixed";
import { seededEmails } from "./emails-seed";

export const emailsFor = (flags: EmailFlags): EmailListItem[] => [
  ...fixedRows(flags),
  ...seededEmails,
];

export const emailsFixtures = {
  list: emailsFor({ p1Tickets: false, externalSends: false }),
  listV1: emailsFor({ p1Tickets: true, externalSends: true }),
  listEmpty: [] as EmailListItem[],
} as const;
// Mock only: F2's emails (§6): 60 from 18 Oct to 18 Nov, the V1 list with the alarm and the regulator's request waiting, and none.
