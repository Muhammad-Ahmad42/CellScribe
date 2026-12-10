import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type ForecastDashProps = { dash: string; reason: string };

export function ForecastDash({ dash, reason }: ForecastDashProps) {
  return (
    <DeferredTooltip content={reason}>
      <span
        tabIndex={0}
        data-forecast-dash
        className="rounded-sm text-text-muted focus-visible:focus-ring"
      >
        <span aria-hidden="true">{dash}</span>
        <VisuallyHidden>{reason}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A figure D8 has none for (D8 §8, §12): a dash, its reason for screen readers and in a tooltip that opens on focus, never 0.
