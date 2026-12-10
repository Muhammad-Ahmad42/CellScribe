"use client";

import { Select as RadixSelect } from "radix-ui";
import { useRef, useState } from "react";

import { useInertBehind } from "@/components/overlays/use-inert-behind";
import { chevronDownGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { Icon } from "./icon";
import { roomBelow } from "./room-below";
import { selectStyles } from "./select-styles";
import { SelectItem } from "./select-item";
import { SelectViewport } from "./select-viewport";

type SelectProps = {
  options: { value: string; label: string }[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  below?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  className?: string;
};

export function Select({
  options,
  value,
  onValueChange,
  placeholder,
  disabled,
  below = false,
  className,
  ...rest
}: SelectProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useInertBehind(open);
  const change = (next: boolean) => {
    if (next && below) roomBelow(trigger.current);
    setOpen(next);
  };
  return (
    <RadixSelect.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      open={open}
      onOpenChange={change}
    >
      <RadixSelect.Trigger
        ref={trigger}
        className={selectStyles().trigger({ className })}
        {...rest}
      >
        <span className="min-w-0 truncate">
          <RadixSelect.Value placeholder={placeholder} />
        </span>
        <RadixSelect.Icon>
          <Icon glyph={chevronDownGlyph} className="shrink-0 text-text-muted" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          avoidCollisions={!below}
          className={mergeClasses(
            "z-(--z-overlay)",
            selectStyles().list(),
            below && "max-w-(--radix-select-trigger-width)",
          )}
        >
          <SelectViewport className="flex flex-col gap-menu-stack">
            {options.map((option) => (
              <SelectItem key={option.value} {...option} />
            ))}
          </SelectViewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
// The Select (cs-select): a trigger and its list drawn as the menu; kept below its trigger when asked, with room made for it.
