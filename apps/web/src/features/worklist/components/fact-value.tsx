import type { Cell } from "../lib/fact-cells";

export function FactValue({ cell }: { cell: Cell }) {
  if (!cell.reason) return <>{cell.text}</>;
  return (
    <span title={cell.reason}>
      <span aria-hidden="true">{cell.text}</span>
      <span className="sr-only">
        {cell.text} {cell.reason}
      </span>
    </span>
  );
}
// One value of a source row (O5 §12): a missing value is a dash that says why, in its tooltip and to a screen reader.
