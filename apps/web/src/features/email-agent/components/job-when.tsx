import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { JobWhen as JobWhenView } from "../lib/job-when";
import type { JobsWords } from "../lib/jobs-words";

type JobWhenProps = { when: JobWhenView; words: JobsWords["when"] };

export function JobWhen({ when, words }: JobWhenProps) {
  const time = (
    <time dateTime={when.iso} className="tabular-nums">
      <span aria-hidden="true">{when.text}</span>
      <VisuallyHidden>{when.spoken}</VisuallyHidden>
    </time>
  );
  if (!when.long) return time;
  return (
    <DeferredTooltip content={words.longWait} side="bottom">
      <span
        tabIndex={0}
        className="inline-flex items-center gap-1 rounded-sm focus-visible:focus-ring"
      >
        <Icon glyph={triangleAlertGlyph} size="sm" className="text-warning" />
        <VisuallyHidden>{words.longWaitMark}</VisuallyHidden>
        {time}
      </span>
    </DeferredTooltip>
  );
}
// A job's When (F4 §4, §12): a time element read in words; a wait over 10 minutes adds a warning icon and its tooltip, never colour alone.
