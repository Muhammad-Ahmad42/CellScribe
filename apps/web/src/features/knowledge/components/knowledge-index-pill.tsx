import { clockGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Tooltip } from "@/components/overlays/tooltip";

import type { KnowledgeWords } from "../lib/knowledge-words";
import type { KnowledgeIndexState } from "../schemas/knowledge-schema";

type KnowledgeIndexPillProps = {
  state: KnowledgeIndexState;
  words: KnowledgeWords["index"];
};

export function KnowledgeIndexPill({ state, words }: KnowledgeIndexPillProps) {
  if (state === "ready") return null;
  if (state === "indexing") {
    return (
      <Pill size="sm" icon={clockGlyph}>
        {words.indexing}
      </Pill>
    );
  }
  return (
    <Tooltip content={words.failedTip}>
      <span tabIndex={0} className="rounded-full focus-visible:focus-ring">
        <Pill size="sm" tone="warning" icon={triangleAlertGlyph}>
          {words.failed}
        </Pill>
      </span>
    </Tooltip>
  );
}
// D12's index state (D12 §8): nothing when ready, "Indexing" while read, a warning "Couldn't read it" with its tooltip.
