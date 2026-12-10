import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Pill } from "@/components/ui/pill";

import type { FileView } from "../lib/load-health-file-view";

type LoadHealthFileStateProps = { file: FileView };

export function LoadHealthFileState({ file }: LoadHealthFileStateProps) {
  const { pill, tip, line, step } = file;
  const mark = pill ? (
    <Pill tone={pill.tone} icon={pill.icon} tabIndex={tip ? 0 : undefined}>
      {pill.label}
    </Pill>
  ) : null;
  return (
    <span className="flex flex-col items-start gap-stack-text">
      {mark && tip ? (
        <DeferredTooltip content={tip} side="bottom">
          {mark}
        </DeferredTooltip>
      ) : (
        mark
      )}
      {step ? (
        <span className="text-secondary text-text-muted">{step}</span>
      ) : null}
      {line ? (
        <span className="text-meta whitespace-normal text-text-muted">
          {line}
        </span>
      ) : null}
    </span>
  );
}
// A file's state in E4's Files table (E4 §8): its pill with the late tooltip, its step while checking, and its line under the pill.
