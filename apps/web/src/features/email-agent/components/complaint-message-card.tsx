"use client";

import { useId } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { checkGlyph, eyeOffGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { SafeEmailBody } from "@/components/ui/safe-email-body";
import { displayName, pluralTemplate } from "@/lib/format";

import { gateLook } from "../lib/gate-look";
import { initialsOf } from "../lib/reply-kinds";
import { incomingTimeText } from "../lib/reply-time";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { IncomingTime } from "./incoming-time";

type ComplaintMessageCardProps = {
  complaint: Complaint;
  words: ComplaintWords;
  zone: string;
  now: number;
};

export function ComplaintMessageCard(props: ComplaintMessageCardProps) {
  const { complaint, words, zone, now } = props;
  const { message, forwarded_by: from, received_at } = complaint;
  const headingId = useId();
  const { message: text } = words.view;
  const name = displayName(from.name ?? from.address);
  const time = incomingTimeText(received_at, zone, now, words.reply.incoming);
  const files = message.attachment_count;
  const subject = displayName(message.subject);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <article aria-labelledby={headingId}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3">
            <Avatar tone="neutral" initials={initialsOf(name)} />
            <span className="flex flex-col">
              <span className="font-semibold">{name}</span>
              <span className="text-secondary text-text-muted">
                {displayName(from.address)}
              </span>
            </span>
          </div>
          <IncomingTime at={received_at} shown={time.shown} full={time.full} />
        </div>
        <h2 id={headingId} className="text-email-subject">
          {subject}
        </h2>
        <SafeEmailBody
          body={{ format: "text", content: message.text }}
          title={subject}
          failedLine={words.reply.incoming.bodyFailed}
          className="wide:max-w-running-text"
        />
        <div className="flex flex-wrap gap-mark-row border-t border-border pt-3">
          <Pill tone="neutral" icon={eyeOffGlyph}>
            {text.masked}
          </Pill>
          {message.gate_checks.map((check) => (
            <Pill key={check.label} {...gateLook(check.state)}>
              {check.label}
            </Pill>
          ))}
          <Pill tone="neutral" icon={checkGlyph}>
            {files === 0 ? text.none : pluralTemplate(text.attachments, files)}
          </Pill>
        </div>
      </article>
    </Card>
  );
}
// F8's incoming complaint (F8 §4.2): who forwarded it and when, the masked subject and text as plain text, and its checks as Pills.
