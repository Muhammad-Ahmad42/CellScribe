import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeAddButton } from "./knowledge-add-button";

type KnowledgeEmptyProps = {
  words: KnowledgeWords;
  q: string;
  reason: string;
  onClear: () => void;
  onAdd: () => void;
};

export function KnowledgeEmpty(props: KnowledgeEmptyProps) {
  const { words, q, reason, onClear, onAdd } = props;
  const { empty } = words;
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold wrap-anywhere">
        {q ? fillTemplate(empty.noMatchTitle, { q }) : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {q ? empty.noMatchLine : empty.line}
      </span>
      {q ? (
        <Button size="sm" onClick={onClear}>
          {words.search.clear}
        </Button>
      ) : (
        <KnowledgeAddButton
          size="sm"
          label={words.add}
          reason={reason}
          onAdd={onAdd}
        />
      )}
    </div>
  );
}
// D12's two empty states (D12 §8): no document yet with "Add a document", or a search with no match with "Clear search".
