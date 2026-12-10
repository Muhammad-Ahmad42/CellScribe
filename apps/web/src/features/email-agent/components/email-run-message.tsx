"use client";

import Link from "next/link";
import { useId } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeEmailBody } from "@/components/ui/safe-email-body";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { initialsOf } from "../lib/reply-kinds";
import { incomingTimeText } from "../lib/reply-time";
import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import type { Email } from "../schemas/email-schema";
import { AttachmentRow } from "./attachment-row";
import { IncomingTime } from "./incoming-time";

type EmailRunMessageProps = {
  email: Email;
  words: RunWords;
  incoming: ReplyWords["incoming"];
  zone: string;
  now: number;
  workspaceId: string;
};

export function EmailRunMessage(props: EmailRunMessageProps) {
  const { email, words, incoming, zone, now, workspaceId } = props;
  const headingId = useId();
  const canQuarantine = useCan("quarantine.read");
  const time = incomingTimeText(email.received_at, zone, now, incoming);
  const sender = displayName(email.sender.name ?? words.message.senderNone);
  const held = email.hold !== null;
  const subject = displayName(email.subject);
  const address = displayName(email.sender.address);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <article aria-labelledby={headingId}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3">
            <Avatar tone="neutral" initials={initialsOf(sender)} />
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold wrap-anywhere">{sender}</span>
              <span className="text-secondary wrap-anywhere text-text-muted">
                {address}
              </span>
            </span>
          </div>
          <IncomingTime
            at={email.received_at}
            shown={time.shown}
            full={time.full}
          />
        </div>
        <h2 id={headingId} className="text-email-subject wrap-anywhere">
          {subject}
        </h2>
        {email.body && !held ? (
          <SafeEmailBody
            body={email.body}
            title={subject}
            failedLine={incoming.bodyFailed}
            className="wide:max-w-running-text"
          />
        ) : (
          <p className="text-secondary text-text-muted">
            {held ? words.message.held : words.message.bodyNone}
            {held && canQuarantine ? (
              <Button asChild kind="tertiary" size="sm" className="ms-1">
                <Link
                  href={hrefFor(
                    "emailAgent.quarantine",
                    { workspaceId },
                    { email: email.id },
                  )}
                >
                  {words.banner.openQuarantine}
                </Link>
              </Button>
            ) : null}
          </p>
        )}
        <ul className="m-0 flex list-none flex-col gap-2 border-t border-border p-0 pt-3">
          {email.attachments.length ? (
            email.attachments.map((file) => (
              <AttachmentRow
                key={file.name}
                {...{ file, workspaceId }}
                words={words.message}
              />
            ))
          ) : (
            <li className="text-secondary text-text-muted">
              {words.message.none}
            </li>
          )}
        </ul>
      </article>
    </Card>
  );
}
// F3's message card (F3 §4.1): the sender, the time with its zone, the subject, the body made safe or held text, and the attachments.
