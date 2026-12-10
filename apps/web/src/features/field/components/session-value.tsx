import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { Shown } from "../lib/session-rows";

type SessionValueProps = { shown: Shown; dash: string };

export function SessionValue({ shown, dash }: SessionValueProps) {
  if (shown.text !== null) {
    return <span className="wrap-anywhere tabular-nums">{shown.text}</span>;
  }
  return (
    <span title={shown.reason ?? undefined} className="text-text-muted">
      <span aria-hidden="true">{dash}</span>
      <VisuallyHidden>{shown.reason ?? dash}</VisuallyHidden>
    </span>
  );
}
// A table value (K14 §8): its text in tabular figures, or a dash that says why there is none, on hover and to screen readers.
