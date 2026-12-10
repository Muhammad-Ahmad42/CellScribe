import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { SentWords } from "../lib/sent-replies-words";

type SentRepliesFooterProps = {
  words: SentWords;
  shown: number;
  hasMore: boolean;
  loading: boolean;
  onMore: () => void;
};

export function SentRepliesFooter(props: SentRepliesFooterProps) {
  const { words, shown, hasMore, loading, onMore } = props;
  const { foot } = words;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="text-secondary text-text-muted tabular-nums">
        {pluralTemplate(foot.showing, shown)}
      </span>
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={onMore}
        >
          {foot.more}
        </Button>
      ) : null}
    </div>
  );
}
// F6's footer (F6 §4): the count at the start, "Show more replies" with its chevron at the end, at full width on a phone.
