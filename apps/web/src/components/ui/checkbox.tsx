import type { InputHTMLAttributes, ReactNode } from "react";

import { tv } from "@/lib/styling/variants";

import { TOUCH_AREA } from "./touch-target";

const checkbox = tv({
  slots: {
    root: `${TOUCH_AREA} flex min-h-target-pointer cursor-pointer items-center gap-check text-body has-disabled:cursor-not-allowed has-disabled:text-text-disabled`,
    box: "m-0 size-check-box flex-none accent-primary focus-visible:focus-ring",
  },
  variants: {
    align: {
      center: {},
      start: { root: "items-start", box: "mt-check-nudge" },
    },
  },
  defaultVariants: { align: "center" },
});

type CheckboxProps = InputHTMLAttributes<HTMLInputElement> & {
  type?: "checkbox" | "radio";
  label: ReactNode;
  align?: "center" | "start";
};

export function Checkbox({
  label,
  type = "checkbox",
  align,
  className,
  ...rest
}: CheckboxProps) {
  const styles = checkbox({ align });
  return (
    <label className={styles.root({ className })}>
      <input type={type} className={styles.box()} {...rest} />
      {label}
    </label>
  );
}
// The Checkbox (cs-check): the browser's own box tinted with the primary colour, its label on the end, centred or top-aligned.
