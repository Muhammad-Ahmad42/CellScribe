"use client";

import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { formatsLine, scheduleLine } from "../lib/running-lines";
import { linkReason } from "../lib/withheld-link";
import type { RunningCardsProps } from "../lib/running-props";
import { RunningCard } from "./running-card";
import { RunningPartMissing } from "./running-part-missing";
import { SetupLink } from "./setup-link";

const LINE = "text-secondary text-text-muted tabular-nums";

export function RunningScheduleCard(props: RunningCardsProps) {
  const { setup, workspaceId, words } = props;
  const { schedules } = setup.running;
  if (!schedules) {
    return (
      <RunningCard label={words.schedule}>
        <RunningPartMissing {...props} />
      </RunningCard>
    );
  }
  const [first, ...others] = schedules;
  return (
    <RunningCard label={words.schedule}>
      {first ? (
        <>
          <span className="text-card-heading wrap-anywhere">{first.name}</span>
          <p className={LINE}>{scheduleLine(first, words)}</p>
          <p className={LINE}>{formatsLine(first, words)}</p>
        </>
      ) : (
        <span className="text-card-heading">{words.noSchedule}</span>
      )}
      {others.length > 0 ? (
        <p className={LINE}>
          {fillTemplate(words.more, { count: others.length })}
        </p>
      ) : null}
      {!first || others.length > 0 ? (
        <SetupLink
          kind="tertiary"
          size="sm"
          className="-ms-3"
          href={hrefFor("settings.schedules", { workspaceId })}
          reason={linkReason(
            setup.withheld_actions,
            "open_schedules",
            words.needsRoles,
          )}
        >
          {words.openSchedules}
        </SetupLink>
      ) : null}
    </RunningCard>
  );
}
// B7's Schedule card (B7 §4, §8): the first schedule in plain words, how many more there are, and the way to J12 for them or for none.
