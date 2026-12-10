import { tv } from "@/lib/styling/variants";

export const inverseActionStyles = tv({
  base: "text-on-inverse hover:bg-bar-action-hover hover:text-on-inverse active:bg-bar-action-hover",
  variants: {
    underline: {
      true: "underline underline-offset-(--link-underline-offset)",
    },
  },
});
// The inverse look of a tertiary button or small icon button on a toast or the bulk bar (05 §10), until Button gains it.
