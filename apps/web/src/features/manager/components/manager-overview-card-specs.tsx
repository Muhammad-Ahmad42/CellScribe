import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import {
  availabilityText,
  countText,
  targetText,
} from "../lib/manager-overview-figures";
import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import type { ManagerOverview } from "../schemas/manager-overview-schema";
import { ManagerOverviewFigure } from "./manager-overview-figure";
import type { HealthCardProps } from "./manager-overview-health-card";

export type CardSpec = Pick<
  HealthCardProps,
  "part" | "label" | "figure" | "line" | "trend" | "pill" | "edge"
> & { key: string };

export function availabilitySpec(
  overview: ManagerOverview,
  words: ManagerOverviewWords,
): CardSpec {
  const { availability: part } = overview;
  const figure = part.value;
  const below = Boolean(figure?.below_target);
  return {
    key: "availability",
    part,
    label: words.cards.availability,
    figure: (
      <ManagerOverviewFigure
        text={figure ? availabilityText(figure) : null}
        reason={figure?.missing_reason ?? null}
        dash={words.dash}
      />
    ),
    line: figure ? targetText(figure, words) : "",
    trend: figure?.trend ?? [],
    pill: below ? (
      <Pill size="sm" tone="critical" icon={octagonAlertGlyph}>
        {words.cards.belowTarget}
      </Pill>
    ) : null,
    edge: below ? "critical" : undefined,
  };
}

export function issueSpec(
  overview: ManagerOverview,
  words: ManagerOverviewWords,
  severity: "critical" | "major",
): CardSpec {
  const { issues: part } = overview;
  const figure = part.value;
  const count = figure?.[severity] ?? 0;
  const critical = severity === "critical";
  const trend = critical ? figure?.trend_critical : figure?.trend_major;
  return {
    key: severity,
    part,
    label: critical ? words.cards.critical : words.cards.major,
    figure: countText(count),
    line: fillTemplate(words.cards.ofIssues, { total: figure?.total ?? 0 }),
    trend: trend ?? [],
    pill:
      count > 0 ? (
        <Pill
          size="sm"
          tone={critical ? "critical" : "warning"}
          icon={critical ? octagonAlertGlyph : triangleAlertGlyph}
        >
          {critical ? words.cards.criticalPill : words.cards.majorPill}
        </Pill>
      ) : null,
    edge: count > 0 ? (critical ? "critical" : "warning") : undefined,
  };
}

export function impactSpec(
  overview: ManagerOverview,
  words: ManagerOverviewWords,
  kind: "users" | "attempts",
): CardSpec {
  const { impact: part } = overview;
  const count = part.value?.[kind];
  return {
    key: kind,
    part,
    label: kind === "users" ? words.cards.users : words.cards.attempts,
    figure: (
      <ManagerOverviewFigure
        text={countText(count?.count ?? null)}
        reason={count?.missing_reason ?? null}
        dash={words.dash}
      />
    ),
    line: count?.line ?? "",
    trend: count?.trend ?? [],
  };
}
// The five health cards' specs (H1 §4, §8): label, figure, line, trend, pill and edge, from one part of the overview.
