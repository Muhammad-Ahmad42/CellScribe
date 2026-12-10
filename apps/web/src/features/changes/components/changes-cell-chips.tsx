import { Chip } from "@/components/ui/chip";
import { fillTemplate } from "@/lib/format";

import type { ChangesWords } from "../lib/changes-words";

type ChangesCellChipsProps = {
  cells: readonly { id: number; name: string }[];
  disabled: boolean;
  words: ChangesWords;
  onRemove: (id: number) => void;
};

export function ChangesCellChips(props: ChangesCellChipsProps) {
  const { cells, disabled, words, onRemove } = props;
  if (!cells.length) return null;
  const { picker } = words;
  return (
    <ul aria-label={picker.chosen} className="flex flex-wrap gap-2">
      {cells.map((cell) => (
        <li key={cell.id}>
          <Chip
            active
            disabled={disabled}
            removeLabel={fillTemplate(picker.remove, { cellName: cell.name })}
            onRemove={() => onRemove(cell.id)}
          >
            {cell.name}
          </Chip>
        </li>
      ))}
    </ul>
  );
}
// The CellPicker's chosen cells (D9 §5, §12): a list labelled "Chosen cells", each a chip with "Remove {cellName}".
