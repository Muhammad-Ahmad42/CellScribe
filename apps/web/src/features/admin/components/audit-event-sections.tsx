import type { AuditViewContext } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import type { AuditEventDetail } from "../schemas/audit-schema";
import { AuditEventChain } from "./audit-event-chain";
import { AuditEventFacts } from "./audit-event-facts";
import { AuditEventProof } from "./audit-event-proof";
import { AuditEventText } from "./audit-event-text";

type AuditEventSectionsProps = {
  detail: AuditEventDetail;
  words: AuditWords;
  context: AuditViewContext;
};

export function AuditEventSections(props: AuditEventSectionsProps) {
  const { detail, words, context } = props;
  return (
    <div className="flex flex-col gap-4">
      <AuditEventFacts detail={detail} context={context} />
      <AuditEventProof detail={detail} words={words} />
      {detail.text ? (
        <AuditEventText text={detail.text} words={words} zone={context.zone} />
      ) : null}
      <AuditEventChain detail={detail} words={words} />
    </div>
  );
}
// One event's sections in order (J14 §4.3): head facts and details, versions and hashes, prompt and output, then the chain.
