"use client";

import { RuleRow } from "@/components/ui/rule-row";
import { Skeleton } from "@/components/ui/skeleton";

import type { OverviewWords } from "../lib/overview-words";
import type { Mailbox } from "../schemas/mailbox-schema";
import { MailboxLastEmail } from "./mailbox-last-email";
import { MailboxStatePill } from "./mailbox-state-pill";

type MailboxRowsProps = {
  mailbox: Mailbox | null | undefined;
  zone: string;
  words: OverviewWords;
};

const PLACEHOLDERS = ["state", "address", "last"] as const;

export function MailboxRows({ mailbox, zone, words }: MailboxRowsProps) {
  const { rows, states } = words.mailbox;
  if (mailbox === undefined) {
    return PLACEHOLDERS.map((key) => (
      <RuleRow
        key={key}
        described
        aria-hidden="true"
        item={<Skeleton className="h-icon-lg w-12" />}
        approver={<Skeleton className="h-icon-lg w-12" />}
      />
    ));
  }
  if (mailbox === null) return null;
  return (
    <>
      <RuleRow
        described
        item={rows.mailbox}
        approver={
          <MailboxStatePill
            state={mailbox.state}
            word={states[mailbox.state]}
          />
        }
      />
      <RuleRow
        described
        item={rows.address}
        approver={<span className="wrap-anywhere">{mailbox.address}</span>}
      />
      <RuleRow
        described
        item={rows.lastEmail}
        approver={
          <MailboxLastEmail
            at={mailbox.last_received_at}
            zone={zone}
            words={words}
          />
        }
      />
    </>
  );
}
// The three mailbox rows of F1's side card (F1 §4): its state pill, its address and its last email, or their skeleton rows.
