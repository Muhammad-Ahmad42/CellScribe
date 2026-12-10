"use client";

import { DropdownMenu } from "radix-ui";

import { Icon } from "./icon";
import { checkGlyph } from "./icons";

type FilterCheckItemProps = {
  text: string;
  checked: boolean;
  onToggle: () => void;
};

const ROW =
  "flex min-h-control-touch w-full cursor-pointer items-center gap-menu-item-pad rounded-sm px-menu-item-pad text-start text-body text-text outline-none select-none hover:bg-primary-soft focus-visible:focus-ring data-highlighted:bg-primary-soft";

export function FilterCheckItem({
  text,
  checked,
  onToggle,
}: FilterCheckItemProps) {
  return (
    <DropdownMenu.CheckboxItem
      checked={checked}
      onCheckedChange={onToggle}
      onSelect={(event) => event.preventDefault()}
      className={ROW}
    >
      <Icon
        glyph={checkGlyph}
        className={checked ? "text-primary-text" : "invisible"}
      />
      <span>{text}</span>
    </DropdownMenu.CheckboxItem>
  );
}
// One choice in a multi-choice filter's list (P257): a check mark when chosen; the list stays open while choices change.
