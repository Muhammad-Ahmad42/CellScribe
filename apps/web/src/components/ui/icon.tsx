import { tokens } from "@cellscribe/tokens";
import { createElement } from "react";

import { tv } from "@/lib/styling/variants";

import type { Glyph } from "./icons/glyph-types";

const icon = tv({
  base: "shrink-0",
  variants: {
    size: {
      sm: "size-icon-sm",
      md: "size-icon",
      lg: "size-icon-lg",
      xl: "size-icon-xl",
      pill: "size-pill-icon-sm",
    },
  },
  defaultVariants: { size: "md" },
});

export type IconSize = "sm" | "md" | "lg" | "xl" | "pill";

type IconProps = {
  glyph: Glyph;
  size?: IconSize;
  label?: string;
  className?: string;
  stroke?: number;
};

export function Icon({
  glyph,
  size,
  label,
  className,
  stroke = tokens.icon.stroke,
}: IconProps) {
  const shared = {
    className: icon({ size, className }),
    "aria-hidden": label ? undefined : true,
    "aria-label": label,
    role: label ? "img" : undefined,
  };
  if ("paths" in glyph) {
    return (
      <svg
        viewBox="0 0 256 256"
        fill="currentColor"
        data-glyph={glyph.name}
        {...shared}
      >
        {glyph.paths.map(([d, opacity]) => (
          <path key={d} d={String(d)} opacity={opacity} />
        ))}
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...shared}
    >
      {glyph.shapes.map(([tag, attributes], index) =>
        createElement(tag, { key: index, ...attributes }),
      )}
    </svg>
  );
}
// An icon of the board set (05 §9), passed as its own export so a page carries only its icons: 14 to 24, stroke 1.75.
