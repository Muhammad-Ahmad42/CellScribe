"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";

import { hasEnoughDays } from "../lib/manager-overview-figures";
import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import type { ManagerOverview } from "../schemas/manager-overview-schema";
import {
  availabilitySpec,
  impactSpec,
  issueSpec,
} from "./manager-overview-card-specs";
import { ManagerOverviewCardSlot } from "./manager-overview-card-slot";
import { ManagerOverviewHealthCard } from "./manager-overview-health-card";

type CardsProps = {
  overview: ManagerOverview;
  words: ManagerOverviewWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function ManagerOverviewHealthCards(props: CardsProps) {
  const { overview, words, access, onRetry } = props;
  const specs = [
    availabilitySpec(overview, words),
    issueSpec(overview, words, "critical"),
    issueSpec(overview, words, "major"),
    impactSpec(overview, words, "users"),
    impactSpec(overview, words, "attempts"),
  ];
  const enough = hasEnoughDays(overview);
  return (
    <ul className="grid grid-fit-kpi-grid gap-4 desktop:grid-cols-5">
      {specs.map(({ key, ...spec }) => (
        <ManagerOverviewCardSlot key={key} {...{ words, access }}>
          <ManagerOverviewHealthCard
            {...spec}
            {...{ enough, words, access, onRetry }}
          />
        </ManagerOverviewCardSlot>
      ))}
    </ul>
  );
}
// H1's five health cards (H1 §4): availability, critical, major, users and attempts, each failing alone behind its own boundary.
