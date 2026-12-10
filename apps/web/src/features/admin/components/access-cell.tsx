import { Icon } from "@/components/ui/icon";
import { checkGlyph, circleDotGlyph, minusGlyph } from "@/components/ui/icons";
import { TableCell } from "@/components/ui/table-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { cellName } from "../lib/roles-text";
import type { RolesWords } from "../lib/roles-words";
import type { AccessCell as Cell } from "../schemas/roles-schema";

type AccessCellProps = { words: RolesWords; cell: Cell };

const GLYPHS = {
  allowed: checkGlyph,
  limited: circleDotGlyph,
  none: minusGlyph,
} as const;

export function AccessCell({ words, cell }: AccessCellProps) {
  const shown =
    cell.access === "allowed"
      ? words.yes
      : cell.access === "limited"
        ? words.limited
        : null;
  return (
    <TableCell className="text-center">
      <span
        className={
          shown
            ? "inline-flex items-center gap-1 text-text"
            : "inline-flex items-center text-text-muted"
        }
      >
        <Icon glyph={GLYPHS[cell.access]} size="sm" />
        {shown ? <span aria-hidden="true">{shown}</span> : null}
        <VisuallyHidden>{cellName(words, cell)}</VisuallyHidden>
      </span>
    </TableCell>
  );
}
// One role's access in J4's table (J4 §4): an icon and "Yes" or "Limited", or a Mist minus, and its full name for screen readers.
