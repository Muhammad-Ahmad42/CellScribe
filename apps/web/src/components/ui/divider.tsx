import type { HTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const divider = tv({
  base: "m-0 h-hairline border-0",
  variants: {
    tone: {
      default: "bg-border",
      rail: "bg-rail-border",
      glass: "bg-glass-line",
    },
  },
  defaultVariants: { tone: "default" },
});

type DividerProps = HTMLAttributes<HTMLHRElement> &
  VariantProps<typeof divider>;

export function Divider({ tone, className, ...rest }: DividerProps) {
  return <hr className={divider({ tone, className })} {...rest} />;
}
// The hairline divider (cs-divider) inside cards and menus, in the rail's own border colour, and in the glass line on glass.
