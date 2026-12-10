"use client";

import { DropdownMenu } from "radix-ui";
import { useContext, type ComponentProps } from "react";

import { switchStyles } from "@/components/ui/switch";
import { mergeClasses } from "@/lib/styling/variants";

import { MenuHost } from "./menu";

type MenuSwitchItemProps = Omit<
  ComponentProps<typeof DropdownMenu.CheckboxItem>,
  "children" | "checked" | "onCheckedChange"
> & {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

const ROW =
  "group flex min-h-control-touch w-full cursor-pointer items-center justify-between gap-menu-item-pad rounded-sm px-menu-item-pad text-start text-body text-text transition-colors outline-none select-none hover:bg-primary-soft focus-visible:focus-ring data-disabled:cursor-not-allowed data-disabled:text-text-disabled data-highlighted:bg-primary-soft";

const switchLook = (label: string, checked: boolean) => {
  const slots = switchStyles();
  const state = checked ? "checked" : "unchecked";
  return (
    <>
      <span>{label}</span>
      <span aria-hidden="true" data-state={state} className={slots.root()}>
        <span data-state={state} className={slots.thumb()} />
      </span>
    </>
  );
};

export function MenuSwitchItem({
  label,
  className,
  onSelect,
  textValue,
  ...rest
}: MenuSwitchItemProps) {
  const host = useContext(MenuHost);
  const classes = mergeClasses(ROW, className);
  if (host !== "menu") {
    const { checked, onCheckedChange, disabled, ...attributes } = rest;
    return (
      <div
        role="menuitemcheckbox"
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        tabIndex={-1}
        data-state={checked ? "checked" : "unchecked"}
        className={classes}
        {...attributes}
        onClick={() => disabled || onCheckedChange(!checked)}
      >
        {switchLook(label, checked)}
      </div>
    );
  }
  return (
    <DropdownMenu.CheckboxItem
      className={classes}
      textValue={textValue}
      {...rest}
      onSelect={(event) => {
        event.preventDefault();
        onSelect?.(event);
      }}
    >
      {switchLook(label, rest.checked)}
    </DropdownMenu.CheckboxItem>
  );
}
// The Menu switch item (P95): a menuitemcheckbox drawn as the Switch that applies at once; drawn in place outside a live menu.
