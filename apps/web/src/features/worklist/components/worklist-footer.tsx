import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { chevronLeftGlyph, chevronRightGlyph } from "@/components/ui/icons";

import { countText, fillWords } from "../lib/format-figures";
import type { WorklistPage } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { PAGE_SIZE } from "../store/worklist-page-store";

type WorklistFooterProps = {
  page: WorklistPage;
  offset: number;
  failed: boolean;
  words: WorklistPageWords;
  onPage: (cursor: string | null) => void;
  onRetry: () => void;
};

export function WorklistFooter(props: WorklistFooterProps) {
  const { page, offset, failed, words, onPage, onRetry } = props;
  const { own } = words;
  const from = page.total ? offset + 1 : 0;
  const to = offset + page.data.length;
  const pages = Math.max(1, Math.ceil(page.total / PAGE_SIZE));
  const n = Math.floor(offset / PAGE_SIZE) + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-1 px-card-inline py-2 text-meta text-text-muted max-tablet:flex-col max-tablet:items-stretch">
      <span className="tabular-nums">
        {fillWords(own.footer, { from, to, total: countText(page.total) })}
      </span>
      {failed ? (
        <span role="alert" className="flex items-center gap-2">
          {own.pageFailed}
          <Button kind="tertiary" size="sm" onClick={onRetry}>
            {words.states.retry}
          </Button>
        </span>
      ) : null}
      <span className="flex items-center justify-between gap-2">
        <IconButton
          size="sm"
          outline
          icon={chevronLeftGlyph}
          label={own.previousPage}
          disabled={!page.prev_cursor && offset === 0}
          onClick={() => onPage(page.prev_cursor)}
        />
        <span className="tabular-nums">
          {fillWords(own.pageOf, { n, m: pages })}
        </span>
        <IconButton
          size="sm"
          outline
          icon={chevronRightGlyph}
          label={own.nextPage}
          disabled={!page.next_cursor}
          onClick={() => onPage(page.next_cursor)}
        />
      </span>
    </div>
  );
}
// D2's footer row (D2 §4, §7): "1–25 of 312 issues …" at the start, the pager and "Page 1 of 13" at the end, a failed page's line.
