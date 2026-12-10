import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { ProgressWords } from "../lib/progress-words";
import type { StepView } from "../lib/step-view";

type StepDetailProps = {
  step: StepView;
  words: ProgressWords;
  healthHref: string | null;
};

export function StepDetail({ step, words, healthHref }: StepDetailProps) {
  const { figure, warnings } = step;
  return (
    <>
      {step.loaded ? (
        <p className="text-meta text-text-muted tabular-nums">{step.loaded}</p>
      ) : null}
      {figure ? (
        <p className="flex flex-wrap items-center gap-x-2 text-meta text-text-muted">
          <span className="tabular-nums">{figure.text}</span>
          {figure.health && healthHref ? (
            <Button asChild kind="tertiary" size="sm">
              <Link href={healthHref}>{words.figures.openHealth}</Link>
            </Button>
          ) : null}
        </p>
      ) : null}
      {warnings.map((warning) => (
        <p
          key={warning.code}
          className="flex flex-wrap items-center gap-x-2 text-meta text-text-muted"
        >
          <Icon glyph={triangleAlertGlyph} size="sm" className="text-warning" />
          {warning.notEnough ? (
            <Pill tone="outline" size="sm">
              {words.warnings.notEnough}
            </Pill>
          ) : null}
          <span>{warning.text}</span>
        </p>
      ))}
    </>
  );
}
// A done step's second lines (E5 §8): when its load did it, its figure with "Open data health", and its warnings with "Not enough data".
