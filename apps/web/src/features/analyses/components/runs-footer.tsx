import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { RunsWords } from "../lib/runs-words";

type RunsFooterProps = {
  words: RunsWords;
  shown: number;
  hasMore: boolean;
  loading: boolean;
  onMore: () => void;
};

export function RunsFooter(props: RunsFooterProps) {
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
// E1's footer (E1 §4): the count at the start, "Show more runs" with its chevron at the end, at full width on a phone.
