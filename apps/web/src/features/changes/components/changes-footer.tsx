import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangesMoreState } from "../store/changes-list-store";

type ChangesFooterProps = {
  words: ChangesWords;
  shown: number;
  total: number;
  hasMore: boolean;
  more: ChangesMoreState;
  onMore: () => void;
};

export function ChangesFooter(props: ChangesFooterProps) {
  const { words, shown, total, hasMore, more, onMore } = props;
  const { foot } = words;
  return (
    <div className="flex flex-col border-t border-border">
      <div className="flex items-center justify-between gap-2 py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch max-tablet:px-4">
        <span className="text-secondary text-text-muted tabular-nums">
          {fillTemplate(foot.showing, { shown, total })}
        </span>
        {hasMore ? (
          <Button
            kind="tertiary"
            size="sm"
            loading={more.status === "loading"}
            trailingIcon={chevronDownGlyph}
            onClick={onMore}
          >
            {foot.more}
          </Button>
        ) : null}
      </div>
      {more.status === "error" ? (
        <div
          role="alert"
          className="flex items-center gap-2 border-t border-border py-2 ps-card-inline pe-3 text-secondary"
        >
          {foot.moreFailed}
          <Button kind="tertiary" size="sm" onClick={onMore}>
            {foot.retry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
// D9's footer (D9 §4, §7): "Showing 50 of 60 changes" and "Show more", with the inline "Couldn't load more changes." and Retry.
