import { formatCount } from "@/lib/format";

import type { AuditWords } from "../lib/audit-words";
import type { AuditEventDetail } from "../schemas/audit-schema";
import { AuditDlRow } from "./audit-dl-row";
import { AuditEventSection } from "./audit-event-section";
import { AuditHashLine } from "./audit-hash-line";

type AuditEventChainProps = { detail: AuditEventDetail; words: AuditWords };

export function AuditEventChain({ detail, words }: AuditEventChainProps) {
  const copy = words.drawer;
  const after = detail.org_ref ? (
    <p className="m-0 text-secondary text-text-muted">{copy.orgRef}</p>
  ) : null;
  return (
    <AuditEventSection title={copy.chain} after={after}>
      <AuditDlRow label={copy.position}>
        <span className="tabular-nums">{formatCount(detail.seq)}</span>
      </AuditDlRow>
      <AuditHashLine
        label={copy.previousHash}
        spoken={copy.previousSpoken}
        hash={detail.prev_hash}
        words={words}
      />
      <AuditHashLine
        label={copy.hash}
        spoken={copy.hashSpoken}
        hash={detail.hash}
        words={words}
      />
    </AuditEventSection>
  );
}
// The drawer's "Chain" (J14 §4.3): the event's position, the previous hash and its own, and the organisation chain's reference when set.
