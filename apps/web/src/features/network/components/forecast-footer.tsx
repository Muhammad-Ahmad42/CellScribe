import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { ForecastWords } from "../lib/forecast-words";
import type { ForecastMoreState } from "../store/forecasts-store";

type ForecastFooterProps = {
  words: ForecastWords;
  shown: number;
  total: number;
  hasMore: boolean;
  more: ForecastMoreState;
  onMore: () => void;
};

export function ForecastFooter(props: ForecastFooterProps) {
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
// D8's footer (D8 §4, §7): "Showing 50 of 60 cells" and "Show more", with the inline "Couldn't load more cells." and Retry.
