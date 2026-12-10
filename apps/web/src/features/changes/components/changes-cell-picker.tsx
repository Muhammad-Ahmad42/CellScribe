"use client";

import { useId } from "react";

import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

import type { CellSearch } from "../hooks/use-changes-choices";
import { useCellPicker } from "../hooks/use-cell-picker";
import type { ChangesWords } from "../lib/changes-words";
import { ChangesCellChips } from "./changes-cell-chips";
import { ChangesCellOptions, optionId } from "./changes-cell-options";

type Control = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type ChangesCellPickerProps = {
  control: Control;
  value: readonly { id: number; name: string }[];
  search: CellSearch;
  disabled: boolean;
  words: ChangesWords;
  onChange: (next: { id: number; name: string }[]) => void;
  onSay: (message: { cell: string; added: boolean }) => void;
};

export function ChangesCellPicker(props: ChangesCellPickerProps) {
  const { control, value, search, disabled, words } = props;
  const listId = useId();
  const picker = useCellPicker(props);
  const { expanded, active, options } = picker;
  const activeId =
    expanded && options[active] ? optionId(listId, active) : undefined;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Input
          {...control}
          icon={searchGlyph}
          role="combobox"
          autoComplete="off"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          placeholder={words.form.cellsPlaceholder}
          value={search.typed}
          readOnly={disabled}
          onChange={(event) => picker.type(event.target.value)}
          onKeyDown={picker.onKeyDown}
          onBlur={() => picker.setOpen(false)}
          onFocus={() => picker.setOpen(Boolean(search.typed.trim()))}
        />
        {expanded ? (
          <ChangesCellOptions
            {...{ listId, options, active, words }}
            status={search.status}
            query={search.typed.trim()}
            onChoose={picker.add}
            onRetry={search.retry}
          />
        ) : (
          <span id={listId} hidden />
        )}
      </div>
      <ChangesCellChips
        cells={value}
        disabled={disabled}
        words={words}
        onRemove={picker.remove}
      />
    </div>
  );
}
// The CellPicker (D9 §5, §12), kept in the feature until the kit takes it: a combobox over the cell search, the chosen cells as chips.
