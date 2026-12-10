"use client";

import { Button } from "@/components/ui/button";
import type { ReadView } from "@/lib/reads";

import type { GroupPage } from "../schemas/choices-schema";
import { CellNamesField } from "./cell-names-field";
import { GroupChecks } from "./group-checks";
import { errorOf, type FieldsProps } from "./new-report-fields";
import { FieldMessage } from "./field-message";
import { NewReportFieldset } from "./new-report-fieldset";
import { NewReportChoice } from "./new-report-choice";

type CoversFieldsProps = FieldsProps & { groups: ReadView<GroupPage> };

function groupReason(
  { resource }: ReadView<GroupPage>,
  words: FieldsProps["words"]["covers"],
) {
  if (resource.status === "error") return words.groupsFailed;
  return resource.status === "empty" ? words.noGroups : null;
}

export function CoversFields(props: CoversFieldsProps) {
  const { values, errors, busy, words, groups, set } = props;
  const { covers } = words;
  const unavailable = values.scheduled ? covers.scheduleLine : null;
  const toggle = (id: string) =>
    set(
      "groupIds",
      values.groupIds.includes(id)
        ? values.groupIds.filter((each) => each !== id)
        : [...values.groupIds, id],
    );
  const pick = (kind: typeof values.covers) => () => set("covers", kind);
  const failed = groups.resource.status === "error";
  return (
    <NewReportFieldset
      legend={covers.legend}
      field="covers"
      error={errorOf(errors, "covers")}
    >
      <NewReportChoice
        name="covers"
        label={covers.all}
        checked={values.covers === "all"}
        busy={busy}
        onChoose={pick("all")}
      />
      <NewReportChoice
        name="covers"
        label={covers.groups}
        checked={values.covers === "groups"}
        busy={busy}
        reason={groupReason(groups, covers)}
        extra={
          failed ? (
            <Button kind="tertiary" size="sm" onClick={groups.retry}>
              {covers.retry}
            </Button>
          ) : null
        }
        onChoose={pick("groups")}
      />
      {values.covers === "groups" ? (
        <>
          <GroupChecks
            groups={groups.resource.data?.data ?? []}
            chosen={values.groupIds}
            busy={busy}
            invalid={Boolean(errors.groupIds)}
            words={covers}
            onToggle={toggle}
          />
          {errors.groupIds?.message ? (
            <FieldMessage message={errors.groupIds.message} />
          ) : null}
        </>
      ) : null}
      <NewReportChoice
        name="covers"
        label={covers.cells}
        checked={values.covers === "cells"}
        busy={busy}
        reason={unavailable}
        onChoose={pick("cells")}
      />
      {values.covers === "cells" ? <CellNamesField {...props} /> : null}
    </NewReportFieldset>
  );
}
// O10's Covers group (O10 §4, §8): all cells, chosen groups by kind or why they are unavailable, and chosen cells typed by name.
