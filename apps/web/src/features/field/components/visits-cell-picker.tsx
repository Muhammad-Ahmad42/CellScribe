"use client";

import { useId } from "react";

import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

import {
  useVisitCellPicker,
  type CellPickerConfig,
} from "../hooks/use-visit-cell-picker";
import type { VisitsFormWords } from "../lib/visits-form-words";
import { VisitsCellChips } from "./visits-cell-chips";
import { optionId, VisitsCellOptions } from "./visits-cell-options";

type Control = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type VisitsCellPickerProps = CellPickerConfig & {
  control: Control;
  words: VisitsFormWords;
};

export function VisitsCellPicker(props: VisitsCellPickerProps) {
  const { control, value, search, words } = props;
  const listId = useId();
  const picker = useVisitCellPicker(props);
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
          placeholder={words.cells.placeholder}
          value={search.typed}
          onChange={(event) => picker.type(event.target.value)}
          onKeyDown={picker.onKeyDown}
          onBlur={() => picker.setOpen(false)}
          onFocus={() => picker.setOpen(Boolean(search.typed.trim()))}
        />
        {expanded ? (
          <VisitsCellOptions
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
      <VisitsCellChips cells={value} words={words} onRemove={picker.remove} />
    </div>
  );
}
// K13's CellPicker (K13 §5): a combobox over the cell search, the chosen cells as chips, adding and removing announced.
