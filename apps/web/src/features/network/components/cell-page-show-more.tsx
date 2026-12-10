import { Button } from "@/components/ui/button";

import type { MoreState } from "../store/cell-page-list-stores";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageShowMoreProps = {
  more: MoreState;
  hasMore: boolean;
  words: CellPageWords["more"];
  onMore: () => void;
};

export function CellPageShowMore(props: CellPageShowMoreProps) {
  const { more, hasMore, words, onMore } = props;
  if (more.status === "error") {
    return (
      <div className="flex flex-wrap items-center gap-2 px-card-inline py-3 text-secondary">
        <span>{words.failed}</span>
        <Button size="sm" onClick={onMore}>
          {words.retry}
        </Button>
      </div>
    );
  }
  if (!hasMore) return null;
  return (
    <div className="px-card-inline py-3">
      <Button
        kind="tertiary"
        size="sm"
        className="-ms-3"
        loading={more.status === "loading"}
        onClick={onMore}
      >
        {words.showMore}
      </Button>
    </div>
  );
}
// D5's "Show more" under the issues or the log (D5 §7): the next 50, or an inline "Couldn't load more." with Retry.
