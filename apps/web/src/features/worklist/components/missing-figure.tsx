import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import { fillWords } from "../lib/format-figures";
import type { SharedWords } from "../lib/worklist-words";

type MissingFigureProps = {
  reason: string | null;
  words: SharedWords;
  className?: string;
  plain?: boolean;
};

export function MissingFigure(props: MissingFigureProps) {
  const { reason, words, className, plain } = props;
  if (!reason) return <span className={className}>{words.dash}</span>;
  const dash = (
    <span tabIndex={plain ? undefined : 0} className={className}>
      <span aria-hidden="true">{words.dash}</span>
      <span className="sr-only">{fillWords(words.noValue, { reason })}</span>
    </span>
  );
  return plain ? (
    dash
  ) : (
    <DeferredTooltip content={reason}>{dash}</DeferredTooltip>
  );
}
// A figure nobody has (E6 §6, D4 §6): a dash with its reason in a tooltip and for screen readers, never 0; plain inside a link.
