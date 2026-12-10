import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Pill } from "@/components/ui/pill";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { LoadView } from "../lib/workspace-load-view";

type LoadStatePillProps = { load: LoadView; dash: string; inline?: boolean };

export function LoadStatePill({ load, dash, inline }: LoadStatePillProps) {
  if (load.kind === "dash") {
    if (inline) {
      return <span className="text-meta text-text-muted">{load.reason}</span>;
    }
    return (
      <DeferredTooltip content={load.reason} describes={false}>
        <span
          tabIndex={0}
          data-load-dash
          className="rounded-sm text-text-muted focus-visible:focus-ring"
        >
          <span aria-hidden="true">{dash}</span>
          <VisuallyHidden>{load.reason}</VisuallyHidden>
        </span>
      </DeferredTooltip>
    );
  }
  const spoken = load.name !== load.word;
  return (
    <DeferredTooltip content={load.tip} side="bottom">
      <Pill tone={load.tone} icon={load.icon} size="sm" tabIndex={0}>
        <span aria-hidden={spoken || undefined}>{load.word}</span>
        {spoken ? <VisuallyHidden>{load.name}</VisuallyHidden> : null}
      </Pill>
    </DeferredTooltip>
  );
}
// I1's load cell (I1 §8): the load Pill with its zone in its name and tooltip, or a dash that reads its reason, never silence.
