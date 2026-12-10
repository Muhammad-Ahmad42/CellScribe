import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { KnowledgeWords } from "../lib/knowledge-words";

type KnowledgeFooterProps = {
  words: KnowledgeWords["foot"];
  shown: number;
  hasMore: boolean;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
};

export function KnowledgeFooter(props: KnowledgeFooterProps) {
  const { words, shown, hasMore, loading, failed, onMore } = props;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="text-secondary text-text-muted tabular-nums">
        {pluralTemplate(words.showing, shown)}
      </span>
      {failed ? (
        <span role="alert" className="text-secondary text-critical">
          {words.moreFailed}
        </span>
      ) : null}
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={onMore}
        >
          {failed ? words.retry : words.more}
        </Button>
      ) : null}
    </div>
  );
}
// D12's footer (D12 §4): the count at the start and "Show more" at the end, at full width on a phone.
