"use client";

import { type KeyboardEvent, useState } from "react";

import type { CellMatch } from "../schemas/changes-schema";
import type { CellSearch } from "./use-changes-choices";

type Chosen = { id: number; name: string };

export type CellPickerConfig = {
  value: readonly Chosen[];
  search: CellSearch;
  onChange: (next: Chosen[]) => void;
  onSay: (message: { cell: string; added: boolean }) => void;
};

type Keys = {
  typed: string;
  move: (step: number) => void;
  choose: () => void;
  close: () => void;
  dropLast: () => void;
};

function keyAction(key: string, keys: Keys): (() => void) | null {
  if (key === "ArrowDown") return () => keys.move(1);
  if (key === "ArrowUp") return () => keys.move(-1);
  if (key === "Enter") return keys.choose;
  if (key === "Escape") return keys.close;
  if (key === "Backspace" && !keys.typed) return keys.dropLast;
  return null;
}

function chosenActions({ value, onChange, onSay }: CellPickerConfig) {
  return {
    add: (cell: CellMatch) => {
      if (value.some((each) => each.id === cell.id)) return;
      onChange([...value, { id: cell.id, name: cell.name }]);
      onSay({ cell: cell.name, added: true });
    },
    remove: (id: number) => {
      const gone = value.find((each) => each.id === id);
      onChange(value.filter((each) => each.id !== id));
      if (gone) onSay({ cell: gone.name, added: false });
    },
  };
}

export function useCellPicker(config: CellPickerConfig) {
  const { value, search } = config;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const options = search.status === "ready" ? search.matches : [];
  const { remove, ...chosen } = chosenActions(config);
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
  const keys: Keys = {
    typed: search.typed,
    move,
    choose: () => options[active] && add(options[active]),
    close: () => setOpen(false),
    dropLast: () => value.length > 0 && remove(value[value.length - 1]!.id),
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const act = keyAction(event.key, keys);
    if (!act) return;
    event.preventDefault();
    act();
  };
  const type = (text: string) => {
    search.type(text);
    setOpen(Boolean(text.trim()));
    setActive(0);
  };
  const expanded = open && Boolean(search.typed.trim());
  return { expanded, active, options, add, remove, type, onKeyDown, setOpen };
}
// D9's CellPicker keys (D9 §12): arrows move, Enter adds, Escape closes, Backspace in an empty box removes the last chip.
