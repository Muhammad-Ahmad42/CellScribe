import type { AccessWords } from "@/components/feedback/access-words";
import { fillTemplate } from "@/lib/format";

import type { AuditWords } from "../lib/audit-words";

type AuditCheckFailureProps = {
  traceId: string;
  words: AuditWords;
  access: AccessWords;
};

export function AuditCheckFailure(props: AuditCheckFailureProps) {
  const { traceId, words, access } = props;
  return (
    <p className="m-0 flex flex-col text-secondary">
      <span className="font-semibold text-critical">
        {words.chain.failedTitle}
      </span>
      <span className="text-meta text-text-muted">
        {fillTemplate(access.reference, { traceId })}
      </span>
    </p>
  );
}
// The chain card's failed check (J14 §8): "Couldn't finish the check" and its reference; the last result stays above it.
