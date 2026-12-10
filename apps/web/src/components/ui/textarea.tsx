import type { ComponentProps } from "react";

import { tv } from "@/lib/styling/variants";

const textarea = tv({
  base: "min-h-textarea-min w-full resize-y rounded-sm border border-border-control bg-surface-1 px-3 py-textarea-block text-body text-text placeholder:text-placeholder focus-visible:border-primary focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-2 disabled:text-text-disabled aria-invalid:border-critical",
});

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={textarea({ className })} {...rest} />;
}
// The Textarea (cs-textarea): a multi-line field with the input's states.
