"use client";

import { AlertRuleDrawer } from "./alert-rule-drawer";
import { ScheduleDrawer } from "./schedule-drawer";
import type { Editing, SchedulesDrawerProps } from "./schedules-drawer";

export function SchedulesDrawerBody(
  props: SchedulesDrawerProps & { editing: Editing },
) {
  const { editing, ...rest } = props;
  const key = editing.item?.id ?? "new";
  if (editing.kind === "rule") {
    return <AlertRuleDrawer key={key} {...rest} held={editing.item} />;
  }
  return <ScheduleDrawer key={key} {...rest} held={editing.item} />;
}
// The drawer's body chunk (J12 §4): the schedule form or the alert rule form, fresh for each item opened.
