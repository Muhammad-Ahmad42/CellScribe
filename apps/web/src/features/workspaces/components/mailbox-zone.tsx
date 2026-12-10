"use client";

import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate, zoneOffset } from "@/lib/format";
import { useMinuteClock } from "@/lib/clock/use-minute-clock";

import type { MailboxWords } from "../lib/setup-checklist-words";

type MailboxZoneProps = { zone: string; words: MailboxWords };

export function MailboxZone({ zone, words }: MailboxZoneProps) {
  const now = useMinuteClock();
  const offset = zoneOffset(zone, now);
  return (
    <div className="flex flex-col">
      <dl>
        <RuleRow
          described
          item={words.timeZone}
          approver={fillTemplate(words.zone, { zone, offset })}
        />
      </dl>
      <p className="text-meta text-text-muted">{words.zoneLine}</p>
    </div>
  );
}
// The workspace's time zone with its offset (B5 §4, §8), and what follows it.
