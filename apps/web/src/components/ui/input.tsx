"use client";

import { useState, type ComponentProps } from "react";

import { eyeGlyph, eyeOffGlyph, type Glyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import { Kbd } from "./kbd";

export const inputStyles = tv({
  base: "h-control w-full rounded-sm border border-border-control bg-surface-1 px-3 text-body text-text transition-colors placeholder:text-placeholder read-only:border-border read-only:bg-surface-2 focus:focus-ring not-read-only:focus:border-primary focus-visible:focus-ring not-read-only:focus-visible:border-primary disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-2 disabled:text-text-disabled aria-invalid:not-read-only:border-critical",
  variants: {
    icon: { true: "ps-input-icon-start" },
    touch: { true: "h-control-touch" },
    reveal: { true: "pe-12" },
  },
});

type Reveal = { showLabel: string; hideLabel: string };

type InputProps = ComponentProps<"input"> & {
  icon?: Glyph;
  kbd?: string;
  touch?: boolean;
  reveal?: Reveal;
};

export function Input({
  icon,
  kbd,
  touch,
  reveal,
  className,
  ...rest
}: InputProps) {
  const [shown, setShown] = useState(false);
  const field = (
    <input
      className={inputStyles({
        icon: Boolean(icon),
        touch,
        reveal: Boolean(reveal),
        className,
      })}
      {...rest}
      type={reveal ? (shown ? "text" : "password") : rest.type}
    />
  );
  if (!icon && !kbd && !reveal) return field;
  return (
    <span className="relative flex items-center">
      {icon ? (
        <Icon
          glyph={icon}
          className="pointer-events-none absolute start-3 text-text-muted"
        />
      ) : null}
      {field}
      {kbd ? (
        <span className="absolute end-input-kbd-offset">
          <Kbd>{kbd}</Kbd>
        </span>
      ) : null}
      {reveal ? (
        <IconButton
          size="sm"
          icon={shown ? eyeOffGlyph : eyeGlyph}
          label={shown ? reveal.hideLabel : reveal.showLabel}
          aria-pressed={shown}
          disabled={rest.disabled}
          className="absolute end-input-action-offset"
          onClick={() => setShown((current) => !current)}
        />
      ) : null}
    </span>
  );
}
// The Input (cs-input): a text field with an optional icon, key hint, touch height and show-password action.
