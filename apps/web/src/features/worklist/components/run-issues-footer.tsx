import { Button } from "@/components/ui/button";
import { chevronDownGlyph, chevronUpGlyph } from "@/components/ui/icons";

import { fillWords } from "../lib/format-figures";
import type { RunIssuesWords } from "../lib/worklist-words";

type RunIssuesFooterProps = {
  shown: number;
  total: number;
  expanded: boolean;
  loading: boolean;
  words: RunIssuesWords;
  onToggle: () => void;
};

export function RunIssuesFooter(props: RunIssuesFooterProps) {
  const { shown, total, expanded, loading, words, onToggle } = props;
  const { own } = words;
  const more = total > shown || expanded;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border py-2 ps-card-inline pe-3">
      <span className="text-secondary text-text-muted tabular-nums">
        {fillWords(own.showing, { shown, total })}
      </span>
      {more ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={expanded ? chevronUpGlyph : chevronDownGlyph}
          onClick={onToggle}
        >
          {expanded ? own.showTop : fillWords(own.showAll, { total })}
        </Button>
      ) : null}
    </div>
  );
}
// E6's issues footer (E6 §4): "Showing 8 of 31" and the button that shows all issues or the top 8 again.
