import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { fill } from "../lib/cell-page-figures";

type CellPageMissingProps = {
  text: string;
  reason: string | null;
  noValue: string;
};

export function CellPageMissing({
  text,
  reason,
  noValue,
}: CellPageMissingProps) {
  if (!reason) return <>{text}</>;
  return (
    <span className="inline-flex flex-col">
      <span aria-hidden="true">{text}</span>
      <VisuallyHidden>{fill(noValue, { reason })}</VisuallyHidden>
      <span aria-hidden="true" className="text-meta text-text-muted">
        {reason}
      </span>
    </span>
  );
}
// A figure that may be missing (05 §4.3): the value, or a dash over its reason, read as "No value: {reason}", never 0.
