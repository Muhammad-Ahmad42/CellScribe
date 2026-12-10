import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";

type ReportSheetFooterProps = {
  shown: number;
  total: number;
  notes: boolean;
  hasMore: boolean;
  loading: boolean;
  words: PreviewWords["sheets"];
  onMore: () => void;
};

export function ReportSheetFooter(props: ReportSheetFooterProps) {
  const { shown, total, notes, hasMore, loading, words, onMore } = props;
  const template = notes ? words.showingNotes : words.showing;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      <span
        role="status"
        className="text-secondary text-text-muted tabular-nums"
      >
        {fillTemplate(template, { shown, total })}
      </span>
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={onMore}
        >
          {words.more}
        </Button>
      ) : null}
    </div>
  );
}
// A sheet's footer (G2 §4.1): "Showing {n} of {total} rows" announced politely, and "Show more rows" while rows remain.
