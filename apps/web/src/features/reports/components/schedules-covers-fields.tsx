"use client";

import { Button } from "@/components/ui/button";
import type { ReadView } from "@/lib/reads";

import type { GroupPage } from "../schemas/choices-schema";
import { FieldMessage } from "./field-message";
import { GroupChecks } from "./group-checks";
import { NewReportChoice } from "./new-report-choice";
import { NewReportFieldset } from "./new-report-fieldset";
import type { NewReportWords } from "../lib/new-report-words";

type SchedulesCoversFieldsProps = {
  covers: "all" | "groups";
  groupIds: string[];
  error: string | undefined;
  busy: boolean;
  groups: ReadView<GroupPage>;
  words: NewReportWords["covers"];
  onCovers: (covers: "all" | "groups") => void;
  onGroups: (ids: string[]) => void;
};

export function SchedulesCoversFields(props: SchedulesCoversFieldsProps) {
  const { covers, groupIds, error, busy, groups, words } = props;
  const { status } = groups.resource;
  const failed = status === "error";
  const reason = failed
    ? words.groupsFailed
    : status === "empty"
      ? words.noGroups
      : null;
  const toggle = (id: string) =>
    props.onGroups(
      groupIds.includes(id)
        ? groupIds.filter((each) => each !== id)
        : [...groupIds, id],
    );
  return (
    <NewReportFieldset legend={words.legend} field="covers">
      <NewReportChoice
        name="covers"
        label={words.all}
        checked={covers === "all"}
        busy={busy}
        onChoose={() => props.onCovers("all")}
      />
      <NewReportChoice
        name="covers"
        label={words.groups}
        checked={covers === "groups"}
        busy={busy}
        reason={reason}
        extra={
          failed ? (
            <Button kind="tertiary" size="sm" onClick={groups.retry}>
              {words.retry}
            </Button>
          ) : null
        }
        onChoose={() => props.onCovers("groups")}
      />
      {covers === "groups" ? (
        <GroupChecks
          groups={groups.resource.data?.data ?? []}
          chosen={groupIds}
          busy={busy}
          invalid={Boolean(error)}
          words={words}
          onToggle={toggle}
        />
      ) : null}
      {error ? <FieldMessage message={error} /> : null}
    </NewReportFieldset>
  );
}
// J12's "Covers" (J12 §4, §8): all cells or chosen groups by kind, or why groups are unavailable, with Retry when they failed.
