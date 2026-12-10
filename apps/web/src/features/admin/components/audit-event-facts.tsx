import {
  detailValueOf,
  MONO_FORMATS,
  utcOf,
  whenOf,
} from "../lib/audit-detail-view";
import { type AuditViewContext, targetOf, whoOf } from "../lib/audit-view";
import type { AuditEventDetail } from "../schemas/audit-schema";
import { AuditDlRow } from "./audit-dl-row";
import { AuditEventSection } from "./audit-event-section";
import { AuditTargetCell } from "./audit-target-cell";

type AuditEventFactsProps = {
  detail: AuditEventDetail;
  context: AuditViewContext;
};

export function AuditEventFacts({ detail, context }: AuditEventFactsProps) {
  const { words, zone } = context;
  const copy = words.drawer;
  const who = whoOf(detail.actor, context);
  return (
    <>
      <p className="m-0 text-card-heading font-semibold">{detail.label}</p>
      <dl className="m-0 flex flex-col gap-2 text-secondary">
        <AuditDlRow label={copy.when}>
          <time dateTime={detail.at}>{whenOf(detail.at, zone)}</time>
          <span className="block text-text-muted tabular-nums">
            {utcOf(detail.at)}
          </span>
        </AuditDlRow>
        <AuditDlRow label={copy.who}>
          {who.sub ? `${who.who} · ${who.sub}` : who.who}
        </AuditDlRow>
        <AuditDlRow label={copy.kind}>{words.kinds[detail.kind]}</AuditDlRow>
        <AuditDlRow label={copy.target}>
          <AuditTargetCell
            target={targetOf(detail.target, context.workspaceId)}
            words={words}
          />
        </AuditDlRow>
      </dl>
      {detail.detail_rows.length ? (
        <AuditEventSection title={copy.details}>
          {detail.detail_rows.map((row, index) => (
            <AuditDlRow key={`${row.label}-${index}`} label={row.label}>
              <span
                translate={row.format === "hash" ? "no" : undefined}
                className={
                  MONO_FORMATS.includes(row.format)
                    ? "font-mono text-code"
                    : undefined
                }
              >
                {detailValueOf(row, zone)}
              </span>
            </AuditDlRow>
          ))}
        </AuditEventSection>
      ) : null}
    </>
  );
}
// The drawer's head facts and "Details" (J14 §4.3): the label, when with the UTC instant, who, kind, target, and the rows as given.
