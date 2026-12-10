"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { MissingReason } from "../schemas/manager-overview-schema";

type ManagerOverviewFigureProps = {
  text: string | null;
  reason: MissingReason | null;
  dash: string;
};

export function ManagerOverviewFigure({
  text,
  reason,
  dash,
}: ManagerOverviewFigureProps) {
  if (text !== null) return <>{text}</>;
  const why = reason?.text ?? "";
  return (
    <DeferredTooltip content={why}>
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {dash}
        <VisuallyHidden>{why}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A figure of H1, or a dash with its reason in a tooltip and in its accessible name, never 0 (H1 §8, missing count).
