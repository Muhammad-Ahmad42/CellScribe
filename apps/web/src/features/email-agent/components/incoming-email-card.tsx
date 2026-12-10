"use client";

import { useId } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { SafeEmailBody } from "@/components/ui/safe-email-body";
import { displayName } from "@/lib/format";

import { initialsOf } from "../lib/reply-kinds";
import { incomingTimeText } from "../lib/reply-time";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { GateCheckPills } from "./gate-check-pills";
import { IncomingTime } from "./incoming-time";

type IncomingEmailCardProps = {
  message: Reply["message"];
  words: ReplyWords["incoming"];
  zone: string;
  now: number;
};

export function IncomingEmailCard({
  message,
  words,
  zone,
  now,
}: IncomingEmailCardProps) {
  const headingId = useId();
  const time = incomingTimeText(message.received_at, zone, now, words);
  const sender = displayName(message.sender_name);
  const subject = displayName(message.subject);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <article aria-labelledby={headingId}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3">
            <Avatar tone="neutral" initials={initialsOf(sender)} />
            <span className="flex flex-col">
              <span className="font-semibold">{sender}</span>
              <span className="text-secondary text-text-muted">
                {displayName(message.sender_address)}
              </span>
            </span>
          </div>
          <IncomingTime
            at={message.received_at}
            shown={time.shown}
            full={time.full}
          />
        </div>
        <h2 id={headingId} className="text-email-subject">
          {subject}
        </h2>
        <SafeEmailBody
          body={message.body}
          title={subject}
          failedLine={words.bodyFailed}
          className="wide:max-w-running-text"
        />
        <GateCheckPills checks={message.gate_checks} words={words} />
      </article>
    </Card>
  );
}
// The email the reply answers (F5 §4.1): the sender, the time with its zone, the subject, the body made safe, and the gate's checks.
