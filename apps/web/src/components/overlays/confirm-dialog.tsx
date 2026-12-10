"use client";

import { useId, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { Dialog } from "./dialog";
import { useOpenState, type OpenStateProps } from "./use-open-state";

export type TypedConfirmation = {
  value: string;
  label: string;
  reason: string;
  mismatch: string;
};

type ConfirmDialogProps = OpenStateProps & {
  trigger?: ReactNode;
  title: ReactNode;
  body: ReactNode;
  keepLabel: string;
  confirmLabel: string;
  confirmName?: string;
  typed?: TypedConfirmation;
  onConfirm: () => void;
};

const asleep =
  "aria-disabled:cursor-not-allowed aria-disabled:bg-surface-3 aria-disabled:text-text-disabled aria-disabled:hover:bg-surface-3 aria-disabled:active:bg-surface-3";

const fold = (text: string) => text.trim().normalize("NFC").toLocaleLowerCase();

function useTypedGate(typed: TypedConfirmation | undefined) {
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const matched = !typed || fold(text) === fold(typed.value);
  return {
    text,
    matched,
    error: tried && !matched ? typed?.mismatch : undefined,
    change: (next: string) => {
      setText(next);
      setTried(false);
    },
    reset: () => {
      setText("");
      setTried(false);
    },
    reject: () => setTried(true),
  };
}

export function ConfirmDialog({
  typed,
  onConfirm,
  keepLabel,
  confirmLabel,
  confirmName,
  ...rest
}: ConfirmDialogProps) {
  const [open, setOpen] = useOpenState(rest);
  const gate = useTypedGate(typed);
  const reasonId = useId();
  const change = (next: boolean) => {
    if (next) gate.reset();
    setOpen(next);
  };
  const confirm = () => {
    if (!gate.matched) return gate.reject();
    onConfirm();
    change(false);
  };
  const actions = (
    <>
      <Button autoFocus={!typed} onClick={() => change(false)}>
        {keepLabel}
      </Button>
      <Button
        kind="danger"
        aria-label={confirmName}
        aria-disabled={gate.matched ? undefined : true}
        aria-describedby={gate.matched ? undefined : reasonId}
        className={asleep}
        onClick={confirm}
      >
        {confirmLabel}
      </Button>
    </>
  );
  return (
    <Dialog
      alert
      size="confirm"
      title={rest.title}
      description={rest.body}
      trigger={rest.trigger}
      open={open}
      onOpenChange={change}
      actions={actions}
    >
      {typed ? (
        <>
          <Field label={typed.label} error={gate.error}>
            {(control) => (
              <Input
                {...control}
                autoFocus
                value={gate.text}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="off"
                onChange={(event) => gate.change(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && confirm()}
              />
            )}
          </Field>
          {gate.matched ? null : (
            <span id={reasonId} className="sr-only">
              {typed.reason}
            </span>
          )}
        </>
      ) : null}
    </Dialog>
  );
}
// The ConfirmDialog (O13): an alert dialog that names what is lost; the long form wakes its danger button once the name is typed.
