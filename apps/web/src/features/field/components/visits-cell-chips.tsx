import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { VisitFormCell } from "../schemas/visits-form-schema";

type VisitsCellChipsProps = {
  cells: readonly VisitFormCell[];
  words: VisitsFormWords;
  onRemove: (id: number) => void;
};

export function VisitsCellChips({
  cells,
  words,
  onRemove,
}: VisitsCellChipsProps) {
  if (!cells.length) return null;
  return (
    <ul
      aria-label={words.cells.chosen}
      className="m-0 flex list-none flex-wrap gap-2 p-0"
    >
      {cells.map((cell) => (
        <li
          key={cell.id}
          className="inline-flex items-center gap-1 rounded-full bg-surface-3 ps-3 pe-1 text-secondary"
        >
          {cell.name}
          <IconButton
            icon={xGlyph}
            iconSize="sm"
            size="sm"
            label={fillTemplate(words.cells.remove, { cell: cell.name })}
            className="rounded-full"
            onClick={() => onRemove(cell.id)}
          />
        </li>
      ))}
    </ul>
  );
}
// The chosen cells as chips (K13 §5), each with a labelled remove button.
