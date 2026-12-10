import { Switch as RadixSwitch } from "radix-ui";
import type { ComponentProps } from "react";

import { tv } from "@/lib/styling/variants";

export const switchStyles = tv({
  slots: {
    root: "relative h-switch-height w-switch-width flex-none rounded-full border-0 bg-border-control transition-colors focus-visible:focus-ring disabled:cursor-not-allowed disabled:bg-surface-3 data-[state=checked]:bg-primary",
    thumb:
      "pointer-events-none absolute start-switch-thumb-inset top-switch-thumb-inset block size-switch-thumb rounded-full bg-switch-thumb shadow-(--shadow-switch-thumb) transition-transform data-[state=checked]:translate-x-switch-thumb-travel rtl:data-[state=checked]:-translate-x-switch-thumb-travel",
  },
});

export function Switch({
  className,
  ...rest
}: ComponentProps<typeof RadixSwitch.Root>) {
  const slots = switchStyles();
  return (
    <RadixSwitch.Root className={slots.root({ className })} {...rest}>
      <RadixSwitch.Thumb className={slots.thumb()} />
    </RadixSwitch.Root>
  );
}
// The Switch (cs-switch): a 40 by 24 track with a 20 thumb, on Radix Switch.
