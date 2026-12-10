import { heldBackText } from "../lib/approval-text";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";

type ItemSubLineProps = { item: Approval; words: ApprovalWords };

export function ItemSubLine({ item, words }: ItemSubLineProps) {
  const held = item.number_check?.held_back ?? 0;
  if (held > 0) {
    return (
      <span className="text-meta text-warning">
        {heldBackText(words.card, held)}
      </span>
    );
  }
  if (!item.detail) return null;
  return <span className="text-meta text-text-muted">{item.detail}</span>;
}
// A table row's sub-line (E7 §4.3): figures held back in warning, in words, or the item's detail in Mist.
