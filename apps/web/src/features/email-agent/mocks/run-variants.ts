import { variantFor } from "@/lib/mock/controls";

import type { Reply } from "../schemas/reply-schema";
import type { RunKind } from "./run-forms";
import { REPLY_SOURCE } from "./reply-problems";

const KINDS: Readonly<Record<string, RunKind>> = {
  runWaitingAnalysis: "analysisWait",
  runStepFailed: "stepFailed",
  runLimitReached: "limit",
  runNeedsAttention: "attention",
  runObserve: "observe",
};

export const NOT_ENOUGH_VARIANT = "runNotEnough";

export const RUN_VARIANTS: readonly string[] = [
  ...Object.keys(KINDS),
  NOT_ENOUGH_VARIANT,
];

export const runVariant = () => variantFor(REPLY_SOURCE) ?? "";

export function forcedKind(reply: Reply | null): RunKind | null {
  return reply ? null : (KINDS[runVariant()] ?? null);
}

export const runFlavour = () => ({
  kind: KINDS[runVariant()] ?? null,
  notEnough: runVariant() === NOT_ENOUGH_VARIANT,
});
// Mock only: the variants the scenario switcher offers for an email run, and the form each one forces.
