import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";

import type { VisitsWords } from "../lib/visits-words";

type VisitsMoreProps = {
  words: VisitsWords;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
};

export function VisitsMore({
  words,
  loading,
  failed,
  onMore,
}: VisitsMoreProps) {
  const { foot } = words;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      {failed ? (
        <span role="alert" className="text-secondary text-critical">
          {foot.moreFailed}
        </span>
      ) : (
        <span aria-hidden="true" />
      )}
      <Button
        kind="tertiary"
        size="sm"
        loading={loading}
        trailingIcon={chevronDownGlyph}
        onClick={onMore}
      >
        {failed ? foot.retry : foot.more}
      </Button>
    </div>
  );
}
// A card's footer (K13 §4, §7): "Show more" for the next page of visits, or the inline failure with "Retry".
