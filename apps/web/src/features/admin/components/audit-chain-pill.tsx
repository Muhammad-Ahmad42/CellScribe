import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { AuditWords } from "../lib/audit-words";
import type { AuditChain } from "../schemas/audit-schema";

type AuditChainPillProps = {
  chain: AuditChain;
  running: boolean;
  words: AuditWords;
};

export function AuditChainPill({ chain, running, words }: AuditChainPillProps) {
  const { chain: copy } = words;
  if (running) {
    return (
      <Pill tone="neutral" icon={clockGlyph}>
        {copy.running}
      </Pill>
    );
  }
  const result = chain.last_check?.result;
  if (result === "broken") {
    return (
      <Pill tone="critical" icon={circleXGlyph}>
        {copy.broken}
      </Pill>
    );
  }
  if (result === "unbroken") {
    return (
      <Pill tone="success" icon={circleCheckGlyph}>
        {copy.unbroken}
      </Pill>
    );
  }
  return <Pill tone="outline">{copy.notChecked}</Pill>;
}
// The chain card's status pill (J14 §8): Unbroken, Broken, Checking or Not checked yet, each an icon or outline with its word.
