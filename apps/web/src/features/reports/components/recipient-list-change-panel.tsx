"use client";

import { Banner } from "@/components/ui/banner";
import { clockGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { displayName, fillTemplate, formatClock } from "@/lib/format";

import {
  type LineContext,
  personName,
  waitedFor,
} from "../lib/recipient-list-lines";
import type { ListChange } from "../schemas/recipient-list-admin-schema";
import { RecipientListChangeActions } from "./recipient-list-change-actions";

type RecipientListChangePanelProps = {
  change: ListChange;
  context: LineContext;
  busy: "approve" | "withdraw" | null;
  onApprove: () => void;
  onReject: () => void;
  onWithdraw: () => void;
};

const TERM = "text-label tracking-label text-text-muted";

export function RecipientListChangePanel(props: RecipientListChangePanelProps) {
  const { change, context, busy } = props;
  const { change: own } = context.words;
  const line = fillTemplate(own.line, {
    name: personName(change.proposed_by, context),
    time: formatClock(change.requested_at, context.zone),
    waiting: waitedFor(change.requested_at, context),
  });
  return (
    <section aria-label={own.pill} className="flex flex-col gap-3">
      {change.approval.approver_count === 0 ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">{own.noOtherLead}</strong>{" "}
          {own.noOtherLine}
        </Banner>
      ) : null}
      <Pill
        tone="neutral"
        icon={clockGlyph}
        data-change-pill
        tabIndex={-1}
        className="self-start"
      >
        {own.pill}
      </Pill>
      <p className="text-secondary tabular-nums">{line}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-secondary">
        {change.rename ? (
          <>
            <dt className={TERM}>{own.name}</dt>
            <dd className="wrap-anywhere">
              {fillTemplate(own.renameLine, {
                from: displayName(change.rename.from),
                to: displayName(change.rename.to),
              })}
            </dd>
          </>
        ) : null}
        {change.adds.length ? <dt className={TERM}>{own.added}</dt> : null}
        {change.adds.map((add) => (
          <dd key={add.address} className="col-start-2 wrap-anywhere">
            {add.name ? `${displayName(add.name)} · ` : null}
            <bdi>{add.address}</bdi>
          </dd>
        ))}
        {change.removes.length ? <dt className={TERM}>{own.removed}</dt> : null}
        {change.removes.map((address) => (
          <dd key={address} className="col-start-2 wrap-anywhere">
            <bdi>{address}</bdi>
          </dd>
        ))}
      </dl>
      <RecipientListChangeActions
        {...props}
        words={context.words}
        busy={busy}
      />
      <VisuallyHidden role="status">
        {busy === "approve" ? own.approving : ""}
      </VisuallyHidden>
    </section>
  );
}
// The waiting change in J11's drawer (J11 §4 item 6): its pill, who proposed it and when, what it adds, removes or renames, its actions.
