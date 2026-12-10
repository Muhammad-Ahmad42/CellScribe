import { MENU_PANEL, menuItemStyles } from "@/components/overlays/menu-panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";

import type { ChangesWords } from "../lib/changes-words";
import type { CellMatch } from "../schemas/changes-schema";

type ChangesCellOptionsProps = {
  listId: string;
  status: "idle" | "searching" | "ready" | "error";
  query: string;
  options: readonly CellMatch[];
  active: number;
  words: ChangesWords;
  onChoose: (cell: CellMatch) => void;
  onRetry: () => void;
};

export const optionId = (listId: string, index: number) =>
  `${listId}-option-${index}`;

const NOTE = "px-menu-item-pad py-2 text-secondary text-text-muted";

export function ChangesCellOptions(props: ChangesCellOptionsProps) {
  const { listId, status, query, options, active, words } = props;
  const { picker } = words;
  return (
    <div
      className={`absolute inset-x-0 top-full z-(--z-overlay) mt-1 ${MENU_PANEL}`}
    >
      <ul id={listId} role="listbox" aria-label={words.form.cells}>
        {options.map((cell, index) => (
          <li
            key={cell.id}
            id={optionId(listId, index)}
            role="option"
            aria-selected={index === active}
            data-highlighted={index === active ? "" : undefined}
            className={menuItemStyles()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => props.onChoose(cell)}
          >
            {cell.name}
          </li>
        ))}
      </ul>
      {status === "searching" ? (
        <div aria-label={picker.searching} className="px-menu-item-pad py-2">
          <Skeleton className="h-3 w-full" />
        </div>
      ) : null}
      {status === "ready" && !options.length ? (
        <p className={NOTE}>{fillTemplate(picker.noMatch, { query })}</p>
      ) : null}
      {status === "error" ? (
        <p role="alert" className={`flex items-center gap-2 ${NOTE}`}>
          {picker.error}
          <Button kind="tertiary" size="sm" onClick={props.onRetry}>
            {picker.retry}
          </Button>
        </p>
      ) : null}
    </div>
  );
}
// The CellPicker's list (D9 §5, §8): the matches as options, one skeleton row while searching, no match, or the error with Retry.
