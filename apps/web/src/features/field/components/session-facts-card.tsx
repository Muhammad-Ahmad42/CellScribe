import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { SessionWords } from "../lib/session-words";
import type { FieldSession } from "../schemas/field-session-schema";
import { SessionValue } from "./session-value";

type SessionFactsCardProps = {
  session: FieldSession;
  zone: string;
  words: SessionWords;
};

export function SessionFactsCard({
  session,
  zone,
  words,
}: SessionFactsCardProps) {
  const { facts, reasons } = words;
  const { started_at: from, ended_at: to, upload, device } = session;
  const day = formatInstantDayWithYear(from, zone);
  const recorded = fillTemplate(to ? facts.recordedValue : facts.recordedOpen, {
    day,
    from: formatClock(from, zone),
    to: to ? formatClock(to, zone) : "",
    zone,
  });
  const last = upload.last_received_at;
  const uploaded = {
    text: last
      ? fillTemplate(facts.uploadedValue, {
          day: formatInstantDayWithYear(last, zone),
          time: formatClock(last, zone),
          zone,
        })
      : null,
    reason: reasons.notUploaded,
  };
  const rows: [string, string][] = [
    [
      facts.visit,
      fillTemplate(facts.visitValue, {
        code: session.visit.site.code,
        reason: displayName(session.visit.reason),
      }),
    ],
    [facts.recordedBy, displayName(session.recorded_by.name)],
    [
      facts.phone,
      fillTemplate(facts.phoneValue, { model: device.model, os: device.os }),
    ],
    [facts.appVersion, device.app_version],
    [facts.plan, displayName(session.test_plan.name)],
    [facts.recorded, recorded],
  ];
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby="session-facts-title">
        <CardHead title={<span id="session-facts-title">{facts.title}</span>} />
        <dl className="flex flex-col gap-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-stack-tight">
              <dt className="text-meta text-text-muted">{label}</dt>
              <dd className="text-secondary wrap-anywhere tabular-nums">
                {value}
              </dd>
            </div>
          ))}
          <div className="flex flex-col gap-stack-tight">
            <dt className="text-meta text-text-muted">{facts.uploaded}</dt>
            <dd className="text-secondary">
              <SessionValue shown={uploaded} dash={words.dash} />
            </dd>
          </div>
        </dl>
      </section>
    </Card>
  );
}
// K14's About this session card (K14 §8): the visit, field engineer, phone, app version, test plan and when it was recorded and uploaded.
