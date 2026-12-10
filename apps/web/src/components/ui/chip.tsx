import type { ButtonHTMLAttributes } from "react";

import { xGlyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

import { Icon } from "./icon";
import { TOUCH_AREA, TOUCH_TARGET } from "./touch-target";

export const chipStyles = tv({
  slots: {
    root: "inline-flex h-control-sm items-center gap-chip rounded-full border border-border-strong bg-surface-1 px-3 text-label whitespace-nowrap text-text focus-visible:focus-ring data-[active=true]:border-primary data-[active=true]:bg-chip-active data-[active=true]:text-primary-text",
    toggle: `${TOUCH_AREA} rounded-full focus-visible:focus-ring`,
    remove: `${TOUCH_TARGET} -me-chip-remove-pull inline-grid size-chip-remove place-items-center rounded-full border-0 bg-transparent text-inherit hover:bg-primary-soft-strong focus-visible:focus-ring pointer-coarse:relative`,
  },
  variants: { single: { true: { root: TOUCH_AREA } } },
});

type Removal =
  | { onRemove?: undefined; removeLabel?: undefined }
  | { onRemove: () => void; removeLabel: string };

type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> &
  Removal & {
    active?: boolean;
    onToggle?: () => void;
  };

export function Chip({
  active = false,
  onToggle,
  onRemove,
  removeLabel,
  className,
  children,
  ...rest
}: ChipProps) {
  const slots = chipStyles({ single: !onRemove });
  if (!onRemove) {
    return (
      <button
        type="button"
        aria-pressed={active}
        data-active={active}
        className={slots.root({ className })}
        onClick={onToggle}
        {...rest}
      >
        {children}
      </button>
    );
  }
  return (
    <span data-active={active} className={slots.root({ className })}>
      <button
        type="button"
        aria-pressed={active}
        className={slots.toggle()}
        onClick={onToggle}
        {...rest}
      >
        {children}
      </button>
      <button
        type="button"
        aria-label={removeLabel}
        className={slots.remove()}
        onClick={onRemove}
      >
        <Icon glyph={xGlyph} size="sm" />
      </button>
    </span>
  );
}
// The Chip (cs-chip): a filter chip with a pressed state and an optional remove button (cs-chip-x), which must have a label.
