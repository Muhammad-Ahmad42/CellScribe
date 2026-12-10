import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { LoadHealthWords } from "../lib/load-health-words";

type LoadHealthCellsFooterProps = {
  words: LoadHealthWords["cells"];
  leftOut: number;
  allowed: boolean;
  hasMore: boolean;
  loading: boolean;
  onIncludeAll: () => void;
  onMore: () => void;
};

export function LoadHealthCellsFooter(props: LoadHealthCellsFooterProps) {
  const { words, leftOut, allowed, hasMore, loading } = props;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="flex flex-wrap items-center gap-2 text-secondary text-text-muted tabular-nums">
        {pluralTemplate(words.leftOut, leftOut)}
        {leftOut > 0 && allowed ? (
          <Button kind="tertiary" size="sm" onClick={props.onIncludeAll}>
            {words.includeAll}
          </Button>
        ) : null}
      </span>
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={props.onMore}
        >
          {words.more}
        </Button>
      ) : null}
    </div>
  );
}
// E4's Cells footer (E4 §4): "{count} cells left out of the next analysis" with "Include them all", and "Show more cells" at the end.
