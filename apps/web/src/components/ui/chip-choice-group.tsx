import { RadioGroup } from "radix-ui";
import type { ComponentProps } from "react";

import { mergeClasses } from "@/lib/styling/variants";

import { chipStyles } from "./chip";

type Option = { value: string; label: string };

type ChipChoiceGroupProps = Omit<
  ComponentProps<typeof RadioGroup.Root>,
  "children" | "value" | "onValueChange" | "defaultValue"
> & {
  options: Option[];
  value: string;
  onValueChange: (value: string) => void;
  label: string;
};

export function ChipChoiceGroup({
  options,
  value,
  onValueChange,
  label,
  className,
  ...rest
}: ChipChoiceGroupProps) {
  const slots = chipStyles({ single: true });
  return (
    <RadioGroup.Root
      {...rest}
      aria-label={label}
      value={value}
      onValueChange={onValueChange}
      className={mergeClasses(
        "flex flex-wrap gap-2 pointer-coarse:gap-y-3",
        className,
      )}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          data-active={option.value === value}
          className={slots.root()}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
// The ChipChoiceGroup (P120): chips that work as a single-choice radio group with arrow keys.
