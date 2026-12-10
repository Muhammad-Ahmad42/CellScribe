"use client";

import { type KeyboardEvent, useState } from "react";

import type { VisitFormCell } from "../schemas/visits-form-schema";
import type { CellMatch } from "../schemas/visits-schema";
import type { VisitCellSearch } from "./use-visit-choices";

export type CellPickerConfig = {
  value: readonly VisitFormCell[];
  search: VisitCellSearch;
  onChange: (next: VisitFormCell[]) => void;
  onSay: (message: { cell: string; added: boolean }) => void;
};

type Keys = {
  move: (step: number) => void;
  choose: (() => void) | undefined;
  close: () => void;
};

function keyAction(key: string, keys: Keys): (() => void) | undefined {
  if (key === "ArrowDown") return () => keys.move(1);
  if (key === "ArrowUp") return () => keys.move(-1);
  if (key === "Enter") return keys.choose;
  if (key === "Escape") return keys.close;
  return undefined;
}

function chosenCells({ value, onChange, onSay }: CellPickerConfig) {
  return {
    add: (cell: CellMatch) => {
      if (value.some((each) => each.id === cell.id)) return;
      onChange([...value, { id: cell.id, name: cell.name, site: cell.site }]);
      onSay({ cell: cell.name, added: true });
    },
    remove: (id: number) => {
      const gone = value.find((each) => each.id === id);
      onChange(value.filter((each) => each.id !== id));
      if (gone) onSay({ cell: gone.name, added: false });
    },
  };
}

export function useVisitCellPicker(config: CellPickerConfig) {
  const { search } = config;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const options = search.status === "ready" ? search.matches : [];
  const { remove, ...chosen } = chosenCells(config);
  const add = (cell: CellMatch) => {
    chosen.add(cell);
    search.clear();
    setActive(0);
  };
  const move = (step: number) => {
    if (!options.length) return;
    setOpen(true);
    setActive((index) => (index + step + options.length) % options.length);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const pick = options[active];
    const close = () => setOpen(false);
    const run = keyAction(event.key, {
      move,
      choose: pick ? () => add(pick) : undefined,
      close,
    });
    if (!run) return;
    event.preventDefault();
    run();
  };
  const type = (text: string) => {
    search.type(text);
    setOpen(Boolean(text.trim()));
    setActive(0);
  };
  const expanded = open && Boolean(search.typed.trim());
  return { expanded, active, options, add, remove, type, onKeyDown, setOpen };
}
// K13's CellPicker keys (K13 §5, D9 §12): arrows move, Enter adds, Escape closes; a chosen cell is added once and says so.
