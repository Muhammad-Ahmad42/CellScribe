import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { formatCount } from "@/lib/format";

import { dash } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";

type UsageFigureProps = {
  value: number | null;
  reason: string | null;
  words: PlansWords["usage"];
};

export function UsageFigure({ value, reason, words }: UsageFigureProps) {
  if (value !== null) return <>{formatCount(value)}</>;
  const why = reason ?? words.notCounted;
  return (
    <span title={why}>
      <span aria-hidden="true">{dash}</span>
      <VisuallyHidden>{why}</VisuallyHidden>
    </span>
  );
}
// One figure of J18's usage (J18 §6): the count with its separators, or a dash that carries the reason it is missing, never zero.
