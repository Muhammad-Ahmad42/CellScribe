import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { EmailRowView } from "../lib/email-row-view";
import { EmailStatePill } from "./email-state-pill";

type EmailDetailProps = {
  state: EmailRowView["state"];
  detail: EmailRowView["detail"];
};

export function EmailDetail({ state, detail }: EmailDetailProps) {
  const line = detail.text ? (
    <span
      className="text-meta text-text-muted tabular-nums"
      tabIndex={detail.tip ? 0 : undefined}
    >
      {detail.text}
    </span>
  ) : null;
  return (
    <span className="flex flex-wrap items-center gap-x-mark-row">
      <EmailStatePill look={state} word={state.word} />
      {line && detail.tip ? (
        <DeferredTooltip content={detail.tip} side="bottom">
          {line}
        </DeferredTooltip>
      ) : (
        line
      )}
    </span>
  );
}
// An email's state pill with its detail after it in Mist (F2 §4, §8); a sent time or a release carries its tooltip.
