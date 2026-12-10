import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import type { SitesWords } from "../lib/sites-words";

type SitesEmptyProps = {
  words: SitesWords;
  search: string | null;
  filtered: boolean;
  importReason: string | undefined;
  onImport: () => void;
  onClear: () => void;
};

function titleOf({ words, search, filtered }: SitesEmptyProps) {
  if (!filtered) return words.empty.title;
  if (search) return fillTemplate(words.noMatch.title, { q: search });
  return words.noMatch.titleFilters;
}

export function SitesEmpty(props: SitesEmptyProps) {
  const { words, filtered, importReason } = props;
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline py-card-block">
      <span className="font-semibold">{titleOf(props)}</span>
      <span className="text-meta text-text-muted">
        {filtered ? words.noMatch.line : words.empty.line}
      </span>
      {filtered ? (
        <Button size="sm" onClick={props.onClear}>
          {words.noMatch.clear}
        </Button>
      ) : (
        <ActionButton
          size="sm"
          allowed={importReason === undefined}
          reason={importReason}
          onClick={props.onImport}
        >
          {words.import}
        </ActionButton>
      )}
    </div>
  );
}
// J9's two empty states (J9 §8): no cell yet with "Import sites and cells", or nothing matches with "Clear search".
