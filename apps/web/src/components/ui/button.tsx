import { Slot } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { type Glyph, loaderGlyph } from "@/components/ui/icons";
import { tv, type VariantProps } from "@/lib/styling/variants";

import { Icon } from "./icon";
import { TOUCH_AREA } from "./touch-target";

export const buttonStyles = tv({
  base: "inline-flex h-control items-center justify-center gap-2 rounded-md border border-transparent px-4 text-control whitespace-nowrap no-underline transition-colors focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-3 disabled:text-text-disabled disabled:shadow-none disabled:plain-text in-data-[density=compact]:focus-visible:-outline-offset-(--focus-ring-width) aria-busy:cursor-progress aria-disabled:cursor-not-allowed aria-disabled:border-transparent aria-disabled:bg-surface-3 aria-disabled:text-text-disabled aria-disabled:shadow-none aria-disabled:plain-text",
  variants: {
    kind: {
      primary:
        "bg-primary font-semibold text-on-primary plain-text hover:bg-primary-hover active:bg-primary-pressed",
      secondary:
        "border-control-edge bg-control-fill text-text shadow-(--shadow-btn-secondary) hover:bg-control-fill-hover active:bg-surface-3 disabled:border-control-edge-disabled disabled:bg-control-fill-disabled in-[.ground-text]:ground-text aria-disabled:border-control-edge-disabled aria-disabled:bg-control-fill-disabled",
      tertiary:
        "bg-transparent px-3 text-primary-text hover:bg-primary-soft active:bg-primary-soft-strong disabled:bg-transparent in-[.ground-text]:ground-text aria-disabled:bg-transparent",
      danger:
        "bg-danger text-on-danger plain-text hover:bg-danger-hover active:bg-danger-pressed",
      "danger-quiet":
        "bg-transparent px-3 text-critical hover:bg-critical-soft in-[.ground-text]:ground-text",
    },
    size: {
      sm: "h-control-sm rounded-control-sm px-3",
      md: "",
      lg: "h-control-lg rounded-control-lg px-btn-lg-inline text-control-lg",
    },
    touch: { true: "h-control-touch" },
    block: { true: "w-full" },
  },
  compoundVariants: [{ size: "lg", touch: true, class: "text-sign-in-action" }],
  defaultVariants: { kind: "secondary", size: "md" },
});

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonStyles> & {
    icon?: Glyph;
    trailingIcon?: Glyph;
    loading?: boolean;
    asChild?: boolean;
    children?: ReactNode;
  };

export function Button({
  kind,
  size,
  touch,
  block,
  icon,
  trailingIcon,
  loading,
  asChild,
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = [TOUCH_AREA, className];
  const styles = buttonStyles({ kind, size, touch, block, class: classes });
  if (asChild) {
    return (
      <Slot.Root className={styles} {...rest}>
        {children}
      </Slot.Root>
    );
  }
  const leading = loading ? loaderGlyph : icon;
  return (
    <button
      type="button"
      aria-busy={loading || undefined}
      className={styles}
      {...rest}
    >
      {leading ? (
        <Icon
          glyph={leading}
          size={size === "lg" ? "lg" : undefined}
          className={loading ? "animate-spinner" : undefined}
        />
      ) : null}
      {children}
      {trailingIcon ? <Icon glyph={trailingIcon} /> : null}
    </button>
  );
}
// The Button (cs-btn): five kinds, three sizes, a touch height, optional icons and a loading state.
