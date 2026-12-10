import type { HTMLAttributes, ReactNode } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";
import type { Glyph } from "@/components/ui/icons";

const SOFT =
  "bg-(--pill-tint) shadow-[inset_0_0_0_var(--spacing-hairline)_color-mix(in_srgb,currentColor_32%,transparent)] group-aria-selected/row:pill-ground";

const TINTED = [
  "critical",
  "warning",
  "success",
  "neutral",
  "primary",
] as const;

const pill = tv({
  base: "inline-flex h-pill items-center gap-1 rounded-full px-2 text-label whitespace-nowrap plain-text",
  variants: {
    tone: {
      critical: "text-critical [--pill-tint:var(--color-critical-soft)]",
      warning: "text-warning [--pill-tint:var(--color-warning-soft)]",
      success: "text-success [--pill-tint:var(--color-success-soft)]",
      neutral: "text-neutral [--pill-tint:var(--color-neutral-soft)]",
      primary: "text-primary-text [--pill-tint:var(--color-primary-soft)]",
      outline: "bg-transparent text-text-muted shadow-(--shadow-pill-outline)",
    },
    ground: { false: "", true: "" },
    size: { md: "", sm: "h-pill-sm px-pill-sm-pad text-mark" },
  },
  compoundVariants: [
    { tone: [...TINTED], ground: false, class: SOFT },
    { tone: [...TINTED], ground: true, class: "pill-ground" },
  ],
  defaultVariants: { tone: "neutral", size: "md", ground: false },
});

type PillTone = NonNullable<VariantProps<typeof pill>["tone"]>;

export type PillLook =
  | { tone?: PillTone; icon: Glyph }
  | { tone?: "neutral" | "primary" | "outline"; icon?: undefined };

type PillProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> &
  Omit<VariantProps<typeof pill>, "tone"> &
  PillLook & { children: ReactNode };

export function Pill({
  tone,
  size,
  ground,
  icon,
  className,
  children,
  ...rest
}: PillProps) {
  return (
    <span className={pill({ tone, size, ground, className })} {...rest}>
      {icon ? <Icon glyph={icon} size={size === "sm" ? "pill" : "sm"} /> : null}
      {children}
    </span>
  );
}
// The Pill (cs-pill): six tones, two sizes, a status icon; a solid ground under its tint in a selected row or with `ground`.
