import { Slot } from "radix-ui";
import type { AnchorHTMLAttributes } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const textLink = tv({
  base: "underline focus-visible:focus-ring",
  variants: {
    tone: {
      primary:
        "text-primary-text decoration-(length:--link-underline) underline-offset-(--link-underline-offset)",
      plain: "",
    },
  },
  defaultVariants: { tone: "primary" },
});

type TextLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  VariantProps<typeof textLink> & { asChild?: boolean };

export function TextLink({ tone, asChild, className, ...rest }: TextLinkProps) {
  const Element = asChild ? Slot.Root : "a";
  return <Element className={textLink({ tone, className })} {...rest} />;
}
// The text link (cs-link): Emerald with its thin underline, or plain in the caller's colour.
