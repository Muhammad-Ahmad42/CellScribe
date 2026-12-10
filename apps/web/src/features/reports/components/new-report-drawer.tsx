"use client";

import { Drawer } from "@/components/overlays/drawer";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { type NewReportProps, useNewReport } from "../hooks/use-new-report";
import { NewReportBanner } from "./new-report-banner";
import { NewReportForm } from "./new-report-form";

const FIRST_DAY = '[data-field="firstDay"] input';

export function NewReportDrawer(props: NewReportProps) {
  const { words, onClose } = props;
  const controls = useNewReport(props);
  const { send, api } = controls;
  const idle = !send.busy && !send.waiting && send.banner?.stop !== "forbidden";
  const label = api.values.scheduled
    ? words.actions.createSchedule
    : words.actions.create;
  return (
    <Drawer
      open
      onOpenChange={(next) => !next && !send.busy && onClose()}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>(FIRST_DAY)?.focus(),
        );
      }}
      title={words.head.title}
      description={words.head.line}
      closeLabel={words.head.close}
      footer={
        <div className="flex w-full flex-col gap-4">
          <NewReportBanner banner={send.banner} />
          <div className="flex gap-2 max-tablet:flex-col">
            <Button
              kind="primary"
              loading={send.busy}
              aria-disabled={idle ? undefined : true}
              onClick={() => idle && void send.submit()}
            >
              {label}
            </Button>
            <Button kind="tertiary" disabled={send.busy} onClick={onClose}>
              {words.actions.cancel}
            </Button>
          </div>
        </div>
      }
    >
      <NewReportForm
        controls={controls}
        words={words}
        onOpenLists={props.onOpenLists}
      />
      <VisuallyHidden role="status">
        {send.busy ? words.head.creating : ""}
      </VisuallyHidden>
    </Drawer>
  );
}
// O10 New report (O10 §4): the kit Drawer from the inline end, its form in the body, the failure banner and the buttons in the foot.
