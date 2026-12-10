"use client";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { useRuleForm } from "../hooks/use-rule-form";
import { useScheduleChoices } from "../hooks/use-schedule-choices";
import { useSchedulesSave } from "../hooks/use-schedules-save";
import type { AlertRule, AlertRulePage } from "../schemas/schedules-schema";
import { saveRule } from "../store/schedules-writes";
import { AlertRuleForm } from "./alert-rule-form";
import type { SchedulesDrawerProps } from "./schedules-drawer";
import { SchedulesDrawerFrame } from "./schedules-drawer-frame";

type AlertRuleDrawerProps = SchedulesDrawerProps & { held: AlertRule | null };

export function AlertRuleDrawer(props: AlertRuleDrawerProps) {
  const { held, words, workspaceId } = props;
  const { show } = useToast();
  const choices = useScheduleChoices(workspaceId, false);
  const catalogue = choices.kpis.resource.data?.data ?? [];
  const unitOf = (slot: string) =>
    catalogue.find((kpi) => String(kpi.slot) === slot)?.unit ?? null;
  const api = useRuleForm(held, words, unitOf);
  const announce = (saved: AlertRule | undefined) => {
    if (held)
      return void show({ tone: "status", message: words.form.ruleSaved });
    const message = fillTemplate(words.form.ruleCreated, {
      group: saved?.group.name ?? "",
      kpi: saved?.kpi.name ?? "",
    });
    show({ tone: "status", message });
  };
  const save = useSchedulesSave({
    form: api.form,
    kind: "rule",
    words,
    write: (values) =>
      saveRule(props.ruleStore, workspaceId, held, api.bodyOf(values)),
    onSaved: (page: AlertRulePage | null) => {
      api.form.reset(api.values);
      announce(page?.data.at(-1));
      props.onClose();
    },
    onGone: () => {
      void props.ruleStore.getState().refresh();
      props.onClose();
    },
  });
  const readOnly = held !== null && !held.allowed_actions.includes("edit");
  return (
    <SchedulesDrawerFrame
      title={held ? words.form.editRule : words.form.createRule}
      words={words}
      busy={save.busy}
      banner={save.banner}
      readOnly={readOnly}
      primary={held ? words.form.save : words.form.createRuleButton}
      saving={words.form.savingRule}
      focus={held ? '[role="dialog"] h2' : '[data-field="groupId"] button'}
      onSubmit={() => void save.submit()}
      onClose={props.onClose}
    >
      <AlertRuleForm
        api={api}
        choices={choices}
        words={words}
        busy={save.busy}
        unit={unitOf(api.values.slot)}
        onOpenLists={props.onOpenLists}
      />
    </SchedulesDrawerFrame>
  );
}
// J12's alert rule drawer (J12 §7): create or edit a rule, its limit checked in the KPI's unit, the toast, and the close.
