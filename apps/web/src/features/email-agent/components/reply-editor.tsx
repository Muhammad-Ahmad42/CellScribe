"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Textarea } from "@/components/ui/textarea";
import { zodResolver } from "@/lib/forms";

import type { ReplyWords } from "../lib/reply-words";
import type { SaveProblem } from "../lib/save-problem";
import { textError } from "../lib/text-error";
import { type ReplyEdit, replyEditSchema } from "../schemas/reply-edit-schema";

type ReplyEditorProps = {
  initial: string;
  words: ReplyWords;
  saving: boolean;
  problem: SaveProblem;
  onChange: (text: string) => void;
  onSave: (text: string) => void;
  onCancel: () => void;
};

export function ReplyEditor({
  initial,
  words,
  saving,
  problem,
  onChange,
  onSave,
  onCancel,
}: ReplyEditorProps) {
  const form = useForm<ReplyEdit>({
    resolver: zodResolver(replyEditSchema),
    defaultValues: { body: initial },
  });
  const { editor, actions } = words;
  useEffect(() => form.setFocus("body"), [form]);
  useEffect(() => {
    if (problem?.kind === "invalid")
      form.setError("body", { message: problem.message });
  }, [problem, form]);
  const error = textError(form.formState.errors.body?.message, editor);
  const field = form.register("body", {
    onChange: (event) => onChange(String(event.target.value)),
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-card-loose"
      onSubmit={form.handleSubmit(({ body }) => onSave(body))}
    >
      {problem && problem.kind !== "invalid" ? (
        <Banner
          tone={problem.kind === "changed" ? "warning" : "critical"}
          icon={problem.kind === "changed" ? triangleAlertGlyph : circleXGlyph}
          role="alert"
        >
          <strong className="font-semibold">
            {problem.kind === "changed"
              ? editor.changedLead
              : editor.saveFailedLead}
          </strong>{" "}
          {problem.cause}
        </Banner>
      ) : null}
      <Field label={editor.label} help={editor.help} error={error}>
        {(control) => (
          <Textarea
            {...control}
            {...field}
            readOnly={saving}
            className="field-sizing-content text-prose wide:max-w-running-text"
          />
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-card-actions">
        <Button
          type="submit"
          kind="primary"
          loading={saving}
          className="max-tablet:w-full"
        >
          {actions.save}
        </Button>
        <Button
          disabled={saving}
          className="max-tablet:w-full"
          onClick={onCancel}
        >
          {actions.cancel}
        </Button>
      </div>
    </form>
  );
}
// F5's editor (F5 §4.3, §8): the reply's text in a field as tall as itself, checked by its schema, with the save's problems and Cancel.
