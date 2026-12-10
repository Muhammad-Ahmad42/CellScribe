import { statusWaitingGlyph } from "@/components/ui/icons";
import { TimelineStep } from "@/components/ui/timeline-step";
import { fillTemplate } from "@/lib/format";

import type { ComplaintWords } from "../lib/complaints-words";
import type { ReplyStep } from "../schemas/reply-schema";
import { StepTime } from "./step-time";

type ComplaintReleaseStepProps = {
  step: ReplyStep;
  words: ComplaintWords;
  zone: string;
  now: number;
};

const LOOK = {
  done: { state: "done" },
  current: { state: "current", icon: statusWaitingGlyph },
  to_do: { state: "waiting", icon: null },
  failed: { state: "failed" },
  stopped: { state: "stopped" },
} as const satisfies Record<ReplyStep["state"], object>;

function labelOf(step: ReplyStep, words: ComplaintWords): string {
  const { release } = words.view;
  const name = step.by_name ?? "";
  switch (step.kind) {
    case "drafted":
      return release.drafted;
    case "checked":
      return release.checked;
    case "edited":
      return step.by_you
        ? release.editedYou
        : fillTemplate(release.edited, { name });
    case "waiting":
      return release.waiting;
    case "approved":
      return release.approved;
    case "rejected":
      return release.rejected;
    default:
      return release.sent;
  }
}

export function ComplaintReleaseStep(props: ComplaintReleaseStepProps) {
  const { step, words, zone, now } = props;
  const label = labelOf(step, words);
  const look = {
    ...LOOK[step.state],
    stateLabel: words.reply.release[step.state],
  };
  if (step.state === "to_do") {
    return (
      <TimelineStep {...look}>
        <span className="text-text-muted">{label}</span>
      </TimelineStep>
    );
  }
  return (
    <TimelineStep {...look}>
      <span className="flex flex-col">
        <span>
          <span className="font-medium">{label}</span>{" "}
          <StepTime step={step} words={words.reply} zone={zone} now={now} />
        </span>
        {step.line ? (
          <span className="text-text-muted">{step.line}</span>
        ) : null}
      </span>
    </TimelineStep>
  );
}
// One step of F8's release (F8 §4.2, §12): its state as an icon and a word, its title, its time and its line.
