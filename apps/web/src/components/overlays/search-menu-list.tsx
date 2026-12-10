"use client";

import { useId, type ReactNode } from "react";

import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

import { SearchMenuOptionRow } from "./search-menu-option-row";
import type { SearchMenuState } from "./use-search-menu";

export type SearchMenuListProps = {
  variant: "popover" | "sheet";
  label: string;
  searchLabel: string;
  placeholder: string;
  noMatch: (query: string) => string;
  shownStatus: (count: number) => string;
  footer?: ReactNode;
  state: SearchMenuState;
  onChoose: (value: string) => void;
  onEscape?: () => void;
};

export function SearchMenuList({
  variant,
  label,
  searchLabel,
  placeholder,
  noMatch,
  shownStatus,
  footer,
  state,
  onChoose,
  onEscape,
}: SearchMenuListProps) {
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;
  const any = state.shown.length > 0;
  return (
    <>
      <Input
        icon={searchGlyph}
        role="combobox"
        aria-label={searchLabel}
        aria-expanded={any}
        aria-controls={any ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={
          state.shown[state.active] ? optionId(state.active) : undefined
        }
        autoComplete="off"
        placeholder={placeholder}
        value={state.query}
        onChange={(event) => state.type(event.target.value)}
        onKeyDown={state.onKeyDown}
      />
      {any ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="-m-1 flex min-h-0 flex-col gap-menu-stack overflow-y-auto p-1"
        >
          {state.shown.map((option, index) => (
            <SearchMenuOptionRow
              key={option.value}
              id={optionId(index)}
              option={option}
              variant={variant}
              active={index === state.active}
              named={variant === "popover" || state.pointed}
              onHighlight={() => state.highlight(index)}
              onChoose={() => onChoose(option.value)}
              onEscape={onEscape}
            />
          ))}
        </ul>
      ) : (
        <p className="flex min-h-menu-item items-center px-menu-item-pad text-secondary text-text-muted">
          {noMatch(state.query)}
        </p>
      )}
      <span role="status" className="sr-only">
        {state.query.trim() ? shownStatus(state.shown.length) : null}
      </span>
      {footer}
    </>
  );
}
// The SearchMenu's body (P95): a combobox Input over a listbox of menu-item options, or one Mist line when nothing matches.
