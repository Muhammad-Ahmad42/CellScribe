import { Timeline } from "@/components/ui/timeline";
import { TimelineStep } from "@/components/ui/timeline-step";

import type { WelcomeWords } from "../lib/setup-words";

export function SetupStepsAhead({ words }: { words: WelcomeWords }) {
  const steps = [
    { title: words.organisationStep, line: words.organisationLine },
    { title: words.workspaceStep, line: words.workspaceLine },
    { title: words.checklistStep, line: words.checklistLine },
  ];
  return (
    <Timeline aria-label={words.stepsLabel}>
      {steps.map((step, index) => (
        <TimelineStep
          key={step.title}
          state={index === 0 ? "current" : "waiting"}
          icon={null}
          stateLabel=""
        >
          <p className="text-secondary-strong">{step.title}</p>
          <p className="text-secondary text-text-muted">{step.line}</p>
        </TimelineStep>
      ))}
    </Timeline>
  );
}
// B1's steps ahead (B1 §4): the approved Timeline of three steps, the first current, each a title and a Mist line.
