import Link from "next/link";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { AuditTargetView } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";

type AuditTargetCellProps = { target: AuditTargetView; words: AuditWords };

export function AuditTargetCell({ target, words }: AuditTargetCellProps) {
  if (target.kind === "link") {
    return (
      <Link
        href={target.href}
        className="rounded-sm text-primary-text focus-visible:focus-ring"
      >
        {target.label}
      </Link>
    );
  }
  if (target.kind === "text") {
    return <span className="text-text-muted">{target.label}</span>;
  }
  return (
    <DeferredTooltip content={words.row.noTarget}>
      <span
        role="img"
        tabIndex={0}
        aria-label={words.row.noTarget}
        className="rounded-sm text-text-muted focus-visible:focus-ring"
      >
        {words.row.dash}
      </span>
    </DeferredTooltip>
  );
}
// An event's target (J14 §4.1, §8): a link to its page, Mist text when it has none, or "—" with its reason when there is no target.
