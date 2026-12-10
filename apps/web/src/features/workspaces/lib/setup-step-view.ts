import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";
import { targetHref } from "@/lib/navigation";

import type { SetupStep } from "../schemas/setup-schema";
import type { ChecklistWords } from "./setup-checklist-words";
import { stepReason } from "./withheld-link";

const FROM_SETUP = new URLSearchParams({ from: "setup" }).toString();

export interface StepOpening {
  href: string | null;
  reason: string | undefined;
}

function stepHref(step: SetupStep, workspaceId: string): string | null {
  const href = step.target ? targetHref(step.target, workspaceId) : null;
  if (href === null) return null;
  return `${href}${href.includes("?") ? "&" : "?"}${FROM_SETUP}`;
}

export function openingOf(
  step: SetupStep,
  workspaceId: string,
  words: ChecklistWords,
): StepOpening {
  const held = stepReason(step.withheld_actions, words);
  if (held) return { href: null, reason: held };
  const href = step.state === "waiting" ? null : stepHref(step, workspaceId);
  if (href) return { href, reason: undefined };
  const reason = step.state === "unknown" ? words.unknown : words.waitingHeld;
  return { href: null, reason };
}

export function stateLine(
  step: SetupStep,
  zone: string,
  words: ChecklistWords,
): string | null {
  if (step.state === "unknown") return words.unknown;
  if (step.state === "waiting") return words.waitingFor;
  if (step.state === "done" && step.done_at) {
    return fillTemplate(words.doneAt, {
      date: formatInstantDayWithYear(step.done_at, zone),
      time: formatClock(step.done_at, zone),
    });
  }
  if (step.state === "skipped" && step.skipped_by && step.skipped_at) {
    return fillTemplate(words.skippedBy, {
      name: step.skipped_by,
      date: formatInstantDayWithYear(step.skipped_at, zone),
    });
  }
  return null;
}

export function stepLabel(
  step: SetupStep,
  index: number,
  words: ChecklistWords,
): string {
  const template = step.required ? words.required : words.optional;
  return fillTemplate(template, { n: index + 1 });
}
// A setup step in words (B5 §7, §8): where its button leads with ?from=setup or why it can't, its state line and its label.
