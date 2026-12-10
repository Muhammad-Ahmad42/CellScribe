"use client";

import { Button } from "@/components/ui/button";

import type { EpisodeCellsView } from "../hooks/use-episode-cells";
import type { EpisodeWords } from "../lib/episode-words";
import { fillWords } from "../lib/format-figures";

type EpisodeCellsFooterProps = {
  view: EpisodeCellsView;
  words: EpisodeWords;
};

export function EpisodeCellsFooter({ view, words }: EpisodeCellsFooterProps) {
  const { own } = words;
  const page = view.page;
  if (!page) return null;
  const more = page.next_cursor !== null || view.loadingMore;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3">
      <span className="text-secondary text-text-muted tabular-nums">
        {fillWords(own.showing, { shown: page.data.length, total: page.total })}
      </span>
      {more && !view.moreError ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={view.loadingMore}
          onClick={view.more}
        >
          {own.showMore}
        </Button>
      ) : null}
    </div>
  );
}
// D3's cells footer (D3 §4, §7): "Showing {shown} of {total} cells" and "Show more" while another page waits.
