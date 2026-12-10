import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { JobsWords } from "../lib/jobs-words";

type JobsFooterProps = {
  words: JobsWords;
  shown: number;
  hasMore: boolean;
  loading: boolean;
  onMore: () => void;
};

export function JobsFooter(props: JobsFooterProps) {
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
// F4's footer (F4 §4): the count at the start, "Show more jobs" with its chevron at the end, at full width on a phone.
