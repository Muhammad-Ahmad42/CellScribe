import { EmptyState } from "@/components/feedback/empty-state";

import { fillWords } from "../lib/format-figures";
import type { SignatureFamily } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";

type FaultSignatureEmptyProps = {
  words: FaultSignatureWords;
  family: SignatureFamily | null;
  onClear: () => void;
};

export function FaultSignatureEmpty({
  words,
  family,
  onClear,
}: FaultSignatureEmptyProps) {
  const { own } = words;
  if (!family) {
    return <EmptyState title={own.emptyTitle} description={own.emptyLine} />;
  }
  return (
    <EmptyState
      title={fillWords(own.filteredTitle, { family: own.family[family] })}
      description={own.filteredLine}
      actionLabel={own.clearFilter}
      onAction={onClear}
    />
  );
}
// D7's empty table (D7 §8): no rule in the workspace, or no rule in the chosen family with "Clear filter".
