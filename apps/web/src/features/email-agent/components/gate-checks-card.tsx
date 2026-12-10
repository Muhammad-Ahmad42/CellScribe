"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import { gateRows } from "../lib/run-gate";
import type { RunWords } from "../lib/run-words";
import { timedLine } from "../lib/timed-line";
import type { Email } from "../schemas/email-schema";
import { GateCheckRow } from "./gate-check-row";
import { TimedText } from "./timed-text";

type GateChecksCardProps = {
  email: Email;
  words: RunWords;
  zone: string;
};

export function GateChecksCard({ email, words, zone }: GateChecksCardProps) {
  const headingId = useId();
  const timeName = words.header.timeName;
  const release = email.release;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <div className="flex flex-col">
          <h2 id={headingId} className="text-card-heading">
            {words.gate.title}
          </h2>
          <span className="text-meta text-text-muted">{words.gate.line}</span>
        </div>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-2 text-secondary">
          {gateRows(email, words.gate).map((row) => (
            <GateCheckRow key={row.key} {...{ row, zone, timeName }} />
          ))}
        </dl>
        {release ? (
          <p className="text-secondary text-text-muted">
            <TimedText
              line={timedLine(words.gate.released, release.at, {
                name: release.by_name,
              })}
              zone={zone}
              name={timeName}
            />
          </p>
        ) : null}
      </section>
    </Card>
  );
}
// F3's gate checks (F3 §4.1, §8): the four checks of the email, decided in code, and the line for a release from quarantine.
