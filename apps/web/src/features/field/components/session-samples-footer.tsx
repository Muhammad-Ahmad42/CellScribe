import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import type { SessionWords } from "../lib/session-words";
import type { SamplesMoreState } from "../store/field-session-store";

type SessionSamplesFooterProps = {
  shown: number;
  total: number;
  more: boolean;
  state: SamplesMoreState;
  words: SessionWords["places"];
  onMore: () => void;
};

export function SessionSamplesFooter(props: SessionSamplesFooterProps) {
  const { shown, total, more, state, words, onMore } = props;
  const failed = state.status === "error";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-card-inline py-3 text-secondary">
      <span className="tabular-nums">
        {fillTemplate(words.showing, { shown, total })}
      </span>
      {failed ? (
        <span role="alert" className="text-critical">
          {words.moreFailed}
        </span>
      ) : null}
      {more || failed ? (
        <Button
          kind="tertiary"
          size="sm"
          loading={state.status === "loading"}
          onClick={onMore}
          data-session-more
        >
          {failed ? words.retry : words.more}
        </Button>
      ) : null}
    </div>
  );
}
// The route readings' footer (K14 §7): how many of how many, "Show more", and an inline failure with Retry that keeps the rows.
