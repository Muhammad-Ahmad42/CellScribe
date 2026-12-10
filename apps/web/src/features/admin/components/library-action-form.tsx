"use client";

import { useEffect, useId } from "react";

import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import { useLibraryActionForm } from "../hooks/use-library-action-form";
import { useLibraryActionSubmit } from "../hooks/use-library-action-submit";
import { CAUSE_FIELD_ID, FORM_ID } from "../lib/action-library-ids";
import { previewLine } from "../lib/action-library-text";
import type { CauseOption } from "../lib/action-library-view";
import type { ActionLibraryWords } from "../lib/action-library-words";
import type { LibraryActionValues } from "../schemas/library-action-form-schema";
import type { LibraryAction } from "../schemas/library-action-schema";
import type { ActionLibraryStore } from "../store/action-library-store";
import { LibraryActionFields } from "./library-action-fields";

export type LibraryActionFormProps = {
  store: ActionLibraryStore;
  workspaceId: string;
  words: ActionLibraryWords;
  action: LibraryAction | null;
  initial: LibraryActionValues;
  causes: CauseOption[];
  setConflict: (shown: boolean) => void;
  close: (focus?: string | null) => void;
};

function useFirstFocus(api: ReturnType<typeof useLibraryActionForm>) {
  useEffect(() => {
    if (api.form.getValues("cause")) return api.form.setFocus("title");
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`#${CAUSE_FIELD_ID} button`)?.focus(),
    );
  }, [api.form]);
}

export function LibraryActionForm(props: LibraryActionFormProps) {
  const { words, action, causes, close } = props;
  const api = useLibraryActionForm(props.initial);
  const save = useLibraryActionSubmit({ ...props, api });
  const headingId = useId();
  useFirstFocus(api);
  const { form: copy } = words;
  const name = action
    ? fillTemplate(copy.editName, { title: action.title })
    : copy.newTitle;
  const ruleText = (message: string | undefined) =>
    message && message in words.rules
      ? words.rules[message as keyof typeof words.rules]
      : message;
  const values = { title: "", owner: "", reference: "", ...api.values };
  return (
    <form
      id={FORM_ID}
      noValidate
      aria-label={name}
      className="flex flex-col gap-4"
      onSubmit={(event) => void save.submit(event)}
    >
      <h3 id={headingId} className="text-card-heading">
        {action ? copy.editTitle : copy.newTitle}
      </h3>
      <LibraryActionFields {...{ api, causes, words, ruleText }} />
      <p className="text-meta text-text-muted">{previewLine(values, words)}</p>
      <div className="flex flex-wrap gap-2 border-t border-border pt-card-actions max-tablet:flex-col">
        <Button type="submit" kind="primary" loading={save.busy}>
          {action ? copy.save : copy.add}
        </Button>
        <Button kind="tertiary" onClick={() => close()}>
          {copy.cancel}
        </Button>
      </div>
    </form>
  );
}
// J13's form (J13 §4.2, §7): New action or Edit action, its fields, the note's preview line, then add or save, and Cancel.
