import { tokens } from "@cellscribe/tokens";
import { extendTailwindMerge } from "tailwind-merge";
import { createTV } from "tailwind-variants";

export type { VariantProps } from "tailwind-variants";

const names = tokens.classNames;

export const mergeClasses = extendTailwindMerge({
  extend: {
    theme: {
      color: [...names.color],
      spacing: [...names.spacing],
      text: [...names.text],
      radius: [...names.radius],
      container: [...names.container],
      font: [...names.font],
      "font-weight": [...names.fontWeight],
      tracking: [...names.tracking],
      ease: [...names.ease],
      animate: [...names.animate],
      blur: [...names.blur],
      breakpoint: [...names.breakpoint],
    },
  },
});

export const tv = createTV({ twMerge: mergeClasses });
// The kit's styling helpers (06 §2.1, ADR 0008): a variant helper and a class merge that know the token names.
