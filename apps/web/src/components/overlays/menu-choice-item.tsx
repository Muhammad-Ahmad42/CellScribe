"use client";

import { DropdownMenu } from "radix-ui";
import { useContext } from "react";

import { segmentedStyles } from "@/components/ui/segmented-control";
import { mergeClasses } from "@/lib/styling/variants";

import { MenuHost } from "./menu";

type Choice = { value: string; label: string };

type MenuChoiceItemProps = {
  label: string;
  options: Choice[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

const ROW =
  "flex h-control-touch items-center justify-between px-menu-item-pad text-body text-text";

export function MenuChoiceItem({
  label,
  options,
  value,
  onValueChange,
  className,
}: MenuChoiceItemProps) {
  const host = useContext(MenuHost);
  const item = (choice: Choice) =>
    segmentedStyles({ chosen: choice.value === value }).item({
      className: "inline-flex items-center outline-none",
    });
  const words = <span aria-hidden="true">{label}</span>;
  if (host !== "menu") {
    return (
      <div
        role="group"
        aria-label={label}
        className={mergeClasses(ROW, className)}
      >
        {words}
        <span className={segmentedStyles().track()}>
          {options.map((choice) => (
            <span
              key={choice.value}
              role="menuitemradio"
              aria-checked={choice.value === value}
              tabIndex={-1}
              className={item(choice)}
              onClick={() => onValueChange(choice.value)}
            >
              {choice.label}
            </span>
          ))}
        </span>
      </div>
    );
  }
  return (
    <DropdownMenu.RadioGroup
      aria-label={label}
      value={value}
      onValueChange={onValueChange}
      className={mergeClasses(ROW, className)}
    >
      {words}
      <span className={segmentedStyles().track()}>
        {options.map((choice) => (
          <DropdownMenu.RadioItem
            key={choice.value}
            value={choice.value}
            className={item(choice)}
            onSelect={(event) => event.preventDefault()}
          >
            {choice.label}
          </DropdownMenu.RadioItem>
        ))}
      </span>
    </DropdownMenu.RadioGroup>
  );
}
// The Menu choice item: a labelled menuitemradio group drawn as the SegmentedControl, such as the theme in the user menu.
