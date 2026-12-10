import type { HTMLAttributes } from "react";

import { tv } from "@/lib/styling/variants";

import { TOUCH_AREA } from "./touch-target";

export const segmentedStyles = tv({
  slots: {
    track: "inline-flex gap-seg rounded-md bg-surface-3 p-seg-track",
    item: `${TOUCH_AREA} h-seg-item rounded-seg-item border-0 bg-transparent px-3 text-control-sm text-text-muted focus-visible:focus-ring`,
  },
  variants: {
    chosen: {
      true: { item: "bg-surface-1 text-text shadow-(--shadow-raised)" },
    },
  },
});

type Option = { value: string; label: string };

type SegmentedControlProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange"
> & {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
};

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  ...rest
}: SegmentedControlProps) {
  return (
    <div
      role="group"
      className={segmentedStyles().track({ className })}
      {...rest}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className={segmentedStyles({
            chosen: option.value === value,
          }).item()}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
// The SegmentedControl (cs-seg): buttons in a track, the chosen one pressed.
