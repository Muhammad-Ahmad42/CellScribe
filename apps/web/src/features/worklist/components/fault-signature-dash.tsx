import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type FaultSignatureDashProps = { dash: string; reason: string };

export function FaultSignatureDash({ dash, reason }: FaultSignatureDashProps) {
  return (
    <DeferredTooltip content={reason}>
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        <span aria-hidden="true">{dash}</span>
        <VisuallyHidden>{reason}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A missing figure as D7 draws it (D7 §8): a dash with its reason in a tooltip and for assistive technology, never a zero.
