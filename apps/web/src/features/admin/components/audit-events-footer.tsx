import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { AuditWords } from "../lib/audit-words";

type AuditEventsFooterProps = {
  words: AuditWords;
  shown: number;
  hasMore: boolean;
  loading: boolean;
  onMore: () => void;
};

export function AuditEventsFooter(props: AuditEventsFooterProps) {
  const { words, shown, hasMore, loading, onMore } = props;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="text-secondary text-text-muted tabular-nums">
        {pluralTemplate(words.foot.showing, shown)}
      </span>
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={onMore}
        >
          {words.foot.more}
        </Button>
      ) : null}
    </div>
  );
}
// J14's footer (J14 §4): the count at the start and "Show more events" at the end while a next page exists.
