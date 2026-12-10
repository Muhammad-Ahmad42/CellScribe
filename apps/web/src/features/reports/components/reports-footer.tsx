import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { ReportListWords } from "../lib/report-list-words";

type ReportsFooterProps = {
  words: ReportListWords;
  shown: number;
  hasMore: boolean;
  loading: boolean;
  onMore: () => void;
};

export function ReportsFooter(props: ReportsFooterProps) {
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
// G1's footer (G1 §4): the count at the start, "Show more reports" with its chevron at the end, at full width on a phone.
