"use client";

import { useId } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUnsaved } from "@/lib/unsaved";

import type { DataSourcesWords } from "../lib/data-sources-words";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

type ArrivalFormProps = {
  initial: string;
  words: DataSourcesWords;
  onCancel: () => void;
  onSave: (time: string) => Promise<void>;
};

export function DataSourcesArrivalForm(props: ArrivalFormProps) {
  const { initial, words, onCancel, onSave } = props;
  const errorId = useId();
  const { register, handleSubmit, formState } = useForm({
    defaultValues: { time: initial },
  });
  const { errors, isDirty, isSubmitting } = formState;
  useUnsaved(isDirty);
  const field = register("time", {
    validate: (value) => TIME.test(value) || words.arrival.invalid,
  });
  return (
    <form
      noValidate
      className="flex flex-col items-end gap-1"
      onSubmit={handleSubmit(({ time }) => onSave(time))}
    >
      <span className="flex flex-wrap items-center justify-end gap-2">
        <Input
          {...field}
          type="time"
          autoFocus
          aria-label={words.arrival.label}
          aria-invalid={errors.time ? true : undefined}
          aria-describedby={errors.time ? errorId : undefined}
          className="w-auto"
        />
        <Button type="submit" size="sm" loading={isSubmitting}>
          {words.arrival.save}
        </Button>
        <Button type="button" kind="tertiary" size="sm" onClick={onCancel}>
          {words.arrival.cancel}
        </Button>
      </span>
      {errors.time ? (
        <span id={errorId} className="text-meta text-critical">
          {errors.time.message}
        </span>
      ) : null}
    </form>
  );
}
// The usual arrival's time Input (J7 §7): HH:MM checked in React Hook Form, kept on a failure, guarded while it holds a change.
