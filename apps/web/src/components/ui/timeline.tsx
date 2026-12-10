import type { HTMLAttributes } from "react";

import { tv } from "@/lib/styling/variants";

const timeline = tv({ base: "m-0 flex list-none flex-col gap-timeline p-0" });

export function Timeline({
  className,
  ...rest
}: HTMLAttributes<HTMLOListElement>) {
  return <ol className={timeline({ className })} {...rest} />;
}
// The Timeline (steps): an ordered list of TimelineSteps.
