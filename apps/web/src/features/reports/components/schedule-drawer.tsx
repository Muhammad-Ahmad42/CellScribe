"use client";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { useScheduleChoices } from "../hooks/use-schedule-choices";
import { useScheduleForm } from "../hooks/use-schedule-form";
import { useSchedulesSave } from "../hooks/use-schedules-save";
import { momentOf } from "../lib/schedules-text";
import type { Schedule, SchedulePage } from "../schemas/schedules-schema";
import { saveSchedule } from "../store/schedules-writes";
import type { SchedulesDrawerProps } from "./schedules-drawer";
import { ScheduleForm } from "./schedule-form";
import { SchedulesDrawerFrame } from "./schedules-drawer-frame";

type ScheduleDrawerProps = SchedulesDrawerProps & { held: Schedule | null };

export function ScheduleDrawer(props: ScheduleDrawerProps) {
  const { held, words, workspaceId, zone, now } = props;
  const { show } = useToast();
  const api = useScheduleForm(held, words);
  const choices = useScheduleChoices(workspaceId, true);
  const announce = (saved: Schedule | undefined) => {
    if (held || !saved) {
      const name = saved?.name ?? held?.name ?? "";
      return void show({
        tone: "status",
        message: fillTemplate(words.form.saved, { name }),
      });
    }
    const next = saved.next_due_at
      ? momentOf(saved.next_due_at, zone, now, words)
      : null;
    const message = fillTemplate(words.form.created, {
      name: saved.name,
      date: next?.date ?? "",
      time: next?.time ?? "",
    });
    const back = { label: words.backToSetup, onAct: props.onBackToSetup };
    show({
      tone: "status",
      message,
      ...(props.fromSetup ? { action: back } : {}),
    });
  };
  const save = useSchedulesSave({
    form: api.form,
    kind: "schedule",
    words,
    write: (values) =>
      saveSchedule(props.scheduleStore, workspaceId, held, api.bodyOf(values)),
    onSaved: (page: SchedulePage | null) => {
      const saved = held
        ? page?.data.find(({ id }) => id === held.id)
        : page?.data.at(-1);
      api.form.reset(api.values);
      announce(saved);
      props.onClose();
    },
    onGone: () => {
      void props.scheduleStore.getState().refresh();
      props.onClose();
    },
  });
  const readOnly = held !== null && !held.allowed_actions.includes("edit");
  const title = held
    ? fillTemplate(words.form.editSchedule, { name: held.name })
    : words.form.createSchedule;
  return (
    <SchedulesDrawerFrame
      title={title}
      words={words}
      busy={save.busy}
      banner={save.banner}
      readOnly={readOnly}
      primary={held ? words.form.save : words.form.createScheduleButton}
      saving={words.form.savingSchedule}
      focus={held ? '[role="dialog"] h2' : '[data-field="name"] input'}
      onSubmit={() => void save.submit()}
      onClose={props.onClose}
    >
      <ScheduleForm
        api={api}
        choices={choices}
        words={words}
        zone={zone}
        now={now}
        busy={save.busy}
        onOpenLists={props.onOpenLists}
      />
    </SchedulesDrawerFrame>
  );
}
// J12's schedule drawer (J12 §7): create or edit, one keyed save, the toast with "Back to setup" from setup, and the close.
