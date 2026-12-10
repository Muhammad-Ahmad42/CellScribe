"use client";

import type { ReactNode } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { zodResolver } from "@/lib/forms";

import type { IssueWords } from "../lib/issue-words";
import type { SaveProblem } from "../lib/save-problem";
import {
  noteEditSchema,
  type NoteEditValues,
} from "../schemas/note-edit-schema";
import { NoteSaveBanner } from "./note-save-banner";

type NoteEditorProps = {
  text: string;
  words: IssueWords;
  saving: boolean;
  problem: SaveProblem | null;
  latest: ReactNode;
  children?: ReactNode;
  onChange: (text: string) => void;
  onSave: (text: string) => void;
  onCancel: () => void;
};

export function NoteEditor(props: NoteEditorProps) {
  const { text, words, saving, problem, latest, children } = props;
  const { own } = words;
  const form = useForm<NoteEditValues>({
    resolver: zodResolver(noteEditSchema),
    defaultValues: { text },
  });
  const wrong = form.formState.errors.text?.message;
  const error =
    wrong && (wrong === "textLong" ? own.textLong : own.textMissing);
  const field = form.register("text", {
    onChange: (event) => props.onChange(String(event.target.value)),
  });
  return (
    <form
      className="flex flex-col gap-card-loose"
      onSubmit={form.handleSubmit((values) => props.onSave(values.text))}
    >
      <NoteSaveBanner problem={problem} words={words} />
      {problem?.kind === "changed" ? latest : null}
      <Field
        label={own.textLabel}
        help={own.textHelp}
        error={problem?.kind === "invalid" ? problem.message : error}
      >
        {(control) => (
          <Textarea
            {...control}
            {...field}
            autoFocus
            rows={8}
            className="field-sizing-content text-prose"
          />
        )}
      </Field>
      {children}
      <div className="flex flex-col gap-2 border-t border-border pt-card-actions">
        <Button type="submit" kind="primary" block loading={saving}>
          {own.save}
        </Button>
        <Button block onClick={props.onCancel}>
          {own.cancel}
        </Button>
      </div>
    </form>
  );
}
// The note editor (D4 §4.3): the text in React Hook Form above code's check and sources; after a 412, the latest text beside yours.
