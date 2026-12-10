import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { DevicesWords } from "../lib/devices-words";

type DevicesFooterProps = {
  words: DevicesWords["foot"];
  shown: number;
  hasMore: boolean;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
};

export function DevicesFooter(props: DevicesFooterProps) {
  const { words, shown, hasMore, loading, failed, onMore } = props;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="text-secondary text-text-muted tabular-nums">
        {pluralTemplate(words.showing, shown)}
      </span>
      {failed ? (
        <span role="alert" className="text-secondary text-critical">
          {words.moreFailed}
        </span>
      ) : null}
      {hasMore ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={onMore}
        >
          {failed ? words.retry : words.more}
        </Button>
      ) : null}
    </div>
  );
}
// J16's footer (J16 §4): the count at the start, "Show more" at the end, and "Couldn't load more devices." with Retry.
