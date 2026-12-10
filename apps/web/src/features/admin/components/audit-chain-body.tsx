"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ActionButton } from "@/components/ui/action-button";
import type { ZoneClock } from "@/lib/format";

import type { AuditChainView } from "../hooks/use-audit-chain";
import type { AuditWords } from "../lib/audit-words";
import type { AuditChain } from "../schemas/audit-schema";
import { AuditChainRows } from "./audit-chain-rows";
import { AuditCheckFailure } from "./audit-check-failure";

export type AuditChainBodyProps = {
  chain: AuditChainView;
  data: AuditChain;
  words: AuditWords;
  access: AccessWords;
  clock: ZoneClock;
  meId: string | null;
};

export function AuditChainBody(props: AuditChainBodyProps) {
  const { chain: view, data, words, access, clock, meId } = props;
  const { running } = view;
  const copy = words.chain;
  const withheld = data.withheld_actions.find(
    (each) => each.action === "verify",
  );
  const failure = running ? null : data.last_failure;
  return (
    <>
      <AuditChainRows chain={data} {...{ words, meId }} zone={clock.zone} />
      {failure ? (
        <AuditCheckFailure traceId={failure.trace_id} {...{ words, access }} />
      ) : null}
      <p className="m-0 text-meta text-text-muted">
        {running ? copy.checking : copy.line}
      </p>
      <div>
        <ActionButton
          size="sm"
          allowed={data.allowed_actions.includes("verify")}
          reason={withheld?.reason}
          loading={running}
          className="max-tablet:w-full"
          onClick={running ? undefined : view.check}
        >
          {failure ? copy.checkAgain : copy.check}
        </ActionButton>
      </div>
    </>
  );
}
// The chain card's body (J14 §8): rule rows, a failed check, the line, and "Check the chain" or its reason from withheld_actions.
