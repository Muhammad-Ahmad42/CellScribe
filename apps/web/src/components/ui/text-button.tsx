import type { ComponentProps } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const textButton = tv({
  base: "rounded-sm text-start focus-visible:focus-ring",
  variants: {
    tone: {
      link: "text-primary-text",
      title: "font-semibold",
      muted: "text-text-muted",
      hint: "tabular-nums underline decoration-dotted underline-offset-(--link-underline-offset)",
    },
  },
  defaultVariants: { tone: "link" },
});

type TextButtonProps = ComponentProps<"button"> &
  VariantProps<typeof textButton>;

export function TextButton({ tone, className, ...rest }: TextButtonProps) {
  return (
    <button
      type="button"
      className={textButton({ tone, className })}
      {...rest}
    />
  );
}
// A button that reads as text, for a name or figure that opens something: link, title, muted or hint.
