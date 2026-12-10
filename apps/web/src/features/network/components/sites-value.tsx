import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { mergeClasses } from "@/lib/styling/variants";

import type { SitesValue as Value } from "../lib/sites-view";

type SitesValueProps = { value: Value; className?: string };

export function SitesValue({ value, className }: SitesValueProps) {
  if (value.missing === null) {
    return <span className={className}>{value.text}</span>;
  }
  return (
    <span className={mergeClasses("text-text-muted", className)}>
      <span aria-hidden="true">{value.text}</span>
      <VisuallyHidden>{value.missing}</VisuallyHidden>
    </span>
  );
}
// One of J9's values (J9 §12): the text, or a dash whose reason is its accessible name, never a zero.
