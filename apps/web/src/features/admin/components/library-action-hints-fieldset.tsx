"use client";

import { Button } from "@/components/ui/button";
import { plusGlyph } from "@/components/ui/icons";

import type { LibraryActionFormApi } from "../hooks/use-library-action-form";
import { ADD_HINT_ID, parameterId } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";
import { firstUnused } from "../lib/library-action-parameters";
import { HINTS_MAX } from "../schemas/library-action-form-schema";
import { LibraryActionHintRow } from "./library-action-hint-row";

type HintsFieldsetProps = {
  api: LibraryActionFormApi;
  words: ActionLibraryWords;
  ruleText: (message: string | undefined) => string | undefined;
};

const focusLater = (selector: string) =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(selector)?.focus(),
  );

export function LibraryActionHintsFieldset(props: HintsFieldsetProps) {
  const { api, words, ruleText } = props;
  const { fields, append, remove } = api.hints;
  const add = () => {
    const taken = api.form.getValues("hints").map((each) => each.parameter);
    append({ parameter: firstUnused(taken), text: "" }, { shouldFocus: false });
    focusLater(`#${parameterId(fields.length)} button`);
  };
  const drop = (index: number) => {
    remove(index);
    focusLater(`#${ADD_HINT_ID}`);
  };
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="text-label tracking-label text-text">
        {words.form.hints}
      </legend>
      <span className="text-meta text-text-muted">{words.form.hintsHelp}</span>
      {fields.map((field, index) => (
        <LibraryActionHintRow
          key={field.id}
          {...{ api, index, words, ruleText }}
          onRemove={() => drop(index)}
        />
      ))}
      {fields.length < HINTS_MAX ? (
        <Button
          id={ADD_HINT_ID}
          kind="tertiary"
          size="sm"
          icon={plusGlyph}
          className="-ms-3 self-start"
          onClick={add}
        >
          {words.form.addHint}
        </Button>
      ) : null}
    </fieldset>
  );
}
// J13's "Parameter hints (optional)" (J13 §4.2): up to five rows, a new one taking the first unused parameter, focus moved as rows change.
