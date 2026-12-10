import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";

import type { SitesWords } from "../lib/sites-words";

type SitesFooterProps = {
  words: SitesWords;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
};

export function SitesFooter({
  words,
  loading,
  failed,
  onMore,
}: SitesFooterProps) {
  const { more } = words;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      {failed ? (
        <span role="alert" className="me-auto text-secondary text-critical">
          {more.failed}
        </span>
      ) : null}
      <Button
        kind="tertiary"
        size="sm"
        loading={loading}
        trailingIcon={failed ? undefined : chevronDownGlyph}
        onClick={onMore}
      >
        {failed ? more.retry : more.show}
      </Button>
    </div>
  );
}
// J9's footer row (J9 §4.6, §7): "Show more" while another page exists, or "Couldn't load more cells." with "Retry".
