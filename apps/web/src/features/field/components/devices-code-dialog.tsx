"use client";

import { useRef } from "react";

import { Dialog } from "@/components/overlays/dialog";
import { Button } from "@/components/ui/button";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  type ZoneClock,
} from "@/lib/format";

import type { DevicesWords } from "../lib/devices-words";
import { DevicesCodeField } from "./devices-code-field";

export type DevicesCodeDialogProps = {
  words: DevicesWords["code"];
  code: string;
  owner: string;
  expiresAt: string;
  clock: ZoneClock;
  onClose: () => void;
};

export function DevicesCodeDialog(props: DevicesCodeDialogProps) {
  const { words, code, owner, expiresAt, clock, onClose } = props;
  const input = useRef<HTMLInputElement | null>(null);
  const day = formatInstantDayWithYear(expiresAt, clock.zone);
  const time = formatClock(expiresAt, clock.zone);
  return (
    <Dialog
      open
      keepOnOutside
      title={fillTemplate(words.title, { owner })}
      description={words.line}
      closeLabel={words.close}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        input.current?.focus();
      }}
      onCloseAutoFocus={(event) => event.preventDefault()}
      actions={
        <Button kind="primary" onClick={onClose}>
          {words.done}
        </Button>
      }
    >
      <DevicesCodeField
        code={code}
        words={words}
        inputRef={(node) => {
          input.current = node;
        }}
      />
      <p className="text-meta text-text-muted">{words.hint}</p>
      <p className="text-meta text-text-muted tabular-nums">
        {fillTemplate(words.expires, { day, time })}
      </p>
      <p role="status" className="sr-only">
        {fillTemplate(words.announce, { owner })}
      </p>
    </Dialog>
  );
}
// J16's one-time code dialog (J16 §7, §12): the code once in a read-only field with a copy button, and the note that it won't return.
