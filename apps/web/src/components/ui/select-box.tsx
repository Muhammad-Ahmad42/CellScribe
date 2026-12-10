import type { ComponentProps } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type SelectBoxProps = Omit<ComponentProps<"input">, "type" | "aria-label"> & {
  label: string;
};

export function SelectBox({ label, className, ...rest }: SelectBoxProps) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      className={mergeClasses(
        "m-[revert] size-check-box cursor-pointer align-baseline accent-primary focus-visible:focus-ring disabled:cursor-not-allowed aria-disabled:cursor-not-allowed",
        className,
      )}
      {...rest}
    />
  );
}
// The checkbox that picks a row or a card, without a visible label: the browser's own box in the primary colour (P44).
