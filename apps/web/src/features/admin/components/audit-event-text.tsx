import { Card } from "@/components/ui/card";
import {
  fillTemplate,
  formatDayWithYear,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { AuditWords } from "../lib/audit-words";
import type { AuditEventDetail } from "../schemas/audit-schema";

type AuditEventTextProps = {
  text: NonNullable<AuditEventDetail["text"]>;
  words: AuditWords;
  zone: string;
};

export function AuditEventText({ text, words, zone }: AuditEventTextProps) {
  const copy = words.drawer;
  const blocks = [
    [copy.prompt, text.prompt],
    [copy.output, text.output],
  ] as const;
  const kept = text.kept_until
    ? fillTemplate(copy.keptUntil, { day: formatDayWithYear(text.kept_until) })
    : null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-card-heading">{copy.text}</h3>
      {text.removed_at ? (
        <p className="m-0 text-secondary text-text-muted">
          {fillTemplate(copy.removed, {
            day: formatInstantDayWithYear(text.removed_at, zone),
            days: text.retention_days,
          })}
        </p>
      ) : (
        <>
          {blocks.map(([label, value]) =>
            value === null ? null : (
              <Card
                key={label}
                tone="flat"
                nested
                className="flex flex-col gap-1 p-3 text-secondary"
              >
                <span className="text-label text-text-muted">{label}</span>
                <span className="wrap-anywhere whitespace-pre-wrap">
                  {value}
                </span>
              </Card>
            ),
          )}
          {kept ? (
            <p className="m-0 text-meta text-text-muted">{kept}</p>
          ) : null}
        </>
      )}
    </section>
  );
}
// A model call's prompt and output as stored, as plain text with "Kept until", or the removed line once purged (J14 §4.3, §8; N18).
