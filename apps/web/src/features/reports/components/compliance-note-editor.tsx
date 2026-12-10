"use client";

import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { zodResolver } from "@/lib/forms";

import type { NoteProblem } from "../hooks/use-cover-note-editor";
import type { ComplianceWords } from "../lib/compliance-words";
import {
  coverNoteFormSchema,
  type CoverNoteValues,
} from "../schemas/compliance-note-schema";
import { ComplianceNoteProblem } from "./compliance-note-problem";

type ComplianceNoteEditorProps = {
  text: string;
  words: ComplianceWords;
  saving: boolean;
  problem: NoteProblem;
  onChange: (text: string) => void;
  onSave: (text: string) => void;
  onCancel: () => void;
};

export function ComplianceNoteEditor(props: ComplianceNoteEditorProps) {
  const { text, words, saving, problem } = props;
  const { note } = words;
  const form = useForm<CoverNoteValues>({
    resolver: zodResolver(coverNoteFormSchema),
    defaultValues: { text },
  });
  const wrong = form.formState.errors.text?.message;
  const message = wrong && (wrong === "long" ? note.long : note.missing);
  const field = form.register("text", {
    onChange: (event) => props.onChange(String(event.target.value)),
  });
  return (
    <form
      className="flex flex-col gap-card-loose"
      onSubmit={form.handleSubmit((values) => props.onSave(values.text))}
    >
      <ComplianceNoteProblem problem={problem} words={words} />
      <Field
        label={note.label}
        help={note.help}
        error={problem?.kind === "invalid" ? problem.message : message}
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
      <div className="flex flex-col gap-2 tablet:flex-row">
        <Button type="submit" kind="primary" loading={saving}>
          {note.save}
        </Button>
        <Button onClick={props.onCancel}>{note.cancel}</Button>
      </div>
    </form>
  );
}
// G3's cover note editor (G3 §7): the text in React Hook Form, a banner when a save is refused, and the primary button first.
