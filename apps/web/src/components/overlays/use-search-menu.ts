"use client";

import { useMemo, useState, type KeyboardEvent } from "react";

export type SearchMenuOption = {
  value: string;
  label: string;
  detail?: string;
  name?: string;
  current?: boolean;
};

export type SearchFilter = (option: SearchMenuOption, query: string) => boolean;

const byLabel: SearchFilter = (option, query) =>
  option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

const MOVES: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

function step(index: number, by: number, count: number) {
  if (index < 0) return by > 0 ? 0 : count - 1;
  return (index + by + count) % count;
}

export function useSearchMenu(
  options: SearchMenuOption[],
  onChoose: (value: string) => void,
  filter: SearchFilter = byLabel,
) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [pointed, setPointed] = useState(false);
  const shown = useMemo(
    () => (query.trim() ? options.filter((o) => filter(o, query)) : options),
    [options, query, filter],
  );
  const highlight = (index: number) => {
    setActive(index);
    setPointed(true);
  };
  const type = (next: string) => {
    setQuery(next);
    setPointed(false);
    setActive(next.trim() ? 0 : -1);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const by = MOVES[event.key];
    if (by && shown.length) highlight(step(active, by, shown.length));
    const chosen = event.key === "Enter" ? shown[active] : undefined;
    if (chosen) onChoose(chosen.value);
    if (by || chosen) event.preventDefault();
  };
  return {
    query,
    type,
    clear: () => type(""),
    active,
    pointed,
    highlight,
    shown,
    onKeyDown,
  };
}

export type SearchMenuState = ReturnType<typeof useSearchMenu>;
// The SearchMenu's state (P95): the typed text, the options it leaves, the highlighted option and whether the person pointed at it.
