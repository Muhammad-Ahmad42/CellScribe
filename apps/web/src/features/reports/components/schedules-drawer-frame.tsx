"use client";

import type { ReactNode } from "react";

import { Drawer } from "@/components/overlays/drawer";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import {
  circleAlertGlyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { useConfirmLeave } from "@/lib/unsaved";

import type { SaveBanner } from "../lib/schedules-errors";
import type { SchedulesWords } from "../lib/schedules-words";

type SchedulesDrawerFrameProps = {
  title: string;
  words: SchedulesWords;
  busy: boolean;
  banner: SaveBanner | null;
  readOnly: boolean;
  primary: string;
  saving: string;
  focus: string;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
};

export function SchedulesDrawerFrame(props: SchedulesDrawerFrameProps) {
  const { words, busy, banner, readOnly } = props;
  const confirmLeave = useConfirmLeave();
  const close = async () => {
    if (busy) return;
    if (await confirmLeave("leave")) props.onClose();
  };
  const foot = (
    <div className="flex w-full flex-col gap-4">
      {banner ? (
        <Banner
          role="alert"
          tone={banner.tone}
          icon={
            banner.tone === "warning" ? triangleAlertGlyph : circleAlertGlyph
          }
        >
          <span>
            {banner.lead ? (
              <strong className="me-1 font-semibold">{banner.lead}</strong>
            ) : null}
            {banner.message}
          </span>
        </Banner>
      ) : null}
      <div className="flex gap-2 max-tablet:flex-col">
        {readOnly ? null : (
          <Button
            kind="primary"
            loading={busy}
            aria-disabled={busy || undefined}
            onClick={() => !busy && props.onSubmit()}
          >
            {props.primary}
          </Button>
        )}
        <Button kind="tertiary" disabled={busy} onClick={() => void close()}>
          {words.form.cancel}
        </Button>
      </div>
    </div>
  );
  return (
    <Drawer
      open
      onOpenChange={(next) => !next && void close()}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>(props.focus)?.focus(),
        );
      }}
      title={props.title}
      closeLabel={words.form.close}
      footer={foot}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!readOnly && !busy) props.onSubmit();
        }}
      >
        {readOnly ? (
          <Banner tone="info" compact icon={infoGlyph} className="mb-4">
            {words.form.readOnly}
          </Banner>
        ) : null}
        <fieldset
          disabled={readOnly}
          className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0"
        >
          {props.children}
        </fieldset>
      </form>
      <VisuallyHidden role="status">{busy ? props.saving : ""}</VisuallyHidden>
    </Drawer>
  );
}
// J12's drawer (J12 §4, §7): the kit Drawer at every width, its fields read only for a reader, the save banner, and Cancel after the guard.
