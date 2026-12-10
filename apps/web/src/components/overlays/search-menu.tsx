"use client";

import type { ReactNode } from "react";

import { Popover } from "./popover";
import { SearchMenuList, type SearchMenuListProps } from "./search-menu-list";
import {
  useSearchMenu,
  type SearchFilter,
  type SearchMenuOption,
} from "./use-search-menu";
import { useOpenState, type OpenStateProps } from "./use-open-state";

type SearchMenuProps = OpenStateProps &
  Omit<SearchMenuListProps, "state" | "variant" | "onEscape"> & {
    variant?: "popover" | "sheet";
    trigger?: ReactNode;
    options: SearchMenuOption[];
    filter?: SearchFilter;
    wide?: boolean;
    className?: string;
  };

export function SearchMenu({
  variant = "popover",
  trigger,
  options,
  filter,
  onChoose,
  open,
  defaultOpen,
  onOpenChange,
  wide,
  className,
  ...list
}: SearchMenuProps) {
  const state = useSearchMenu(options, onChoose, filter);
  const [isOpen, setOpen] = useOpenState({ open, defaultOpen, onOpenChange });
  const change = (next: boolean) => {
    if (!next) state.clear();
    setOpen(next);
  };
  const onEscape = () => {
    if (state.query) state.clear();
    else change(false);
  };
  const body = (
    <SearchMenuList
      variant={variant}
      state={state}
      onChoose={onChoose}
      onEscape={variant === "popover" ? onEscape : undefined}
      {...list}
    />
  );
  if (variant === "sheet" || !trigger) {
    return <div className="flex min-h-0 flex-col gap-menu-stack">{body}</div>;
  }
  return (
    <Popover
      trigger={trigger}
      label={list.label}
      open={isOpen}
      onOpenChange={change}
      onEscapeKeyDown={(event) => {
        if (!state.query) return;
        event.preventDefault();
        state.clear();
      }}
      wide={wide}
      className={className}
    >
      {body}
    </Popover>
  );
}
// The SearchMenu (P95): a search above a menu list, in a popover under its trigger or inside the phone Sheet.
