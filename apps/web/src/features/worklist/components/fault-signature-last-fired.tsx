import { lastFiredOf, reasonOf } from "../lib/fault-signature-text";
import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureDash } from "./fault-signature-dash";

type FaultSignatureLastFiredProps = {
  rule: SignatureRule;
  words: FaultSignatureWords;
};

export function FaultSignatureLastFired({
  rule,
  words,
}: FaultSignatureLastFiredProps) {
  const { own, shared } = words;
  const day = lastFiredOf(rule);
  if (day) return day;
  const reason = rule.counts_missing ? reasonOf(own, rule) : own.neverFired;
  return <FaultSignatureDash dash={shared.dash} reason={reason} />;
}
// A rule's last fired day (D7 §6): "17 Nov 2026", or a dash saying it has not fired or could not be counted.
