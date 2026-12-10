import { type ReactNode, useId } from "react";
import { type Control, Controller, type FieldErrors } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";

import type { CauseChoice } from "../lib/cause-choices";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import {
  type CauseFormValues,
  NOT_SURE_CHOICE,
  OTHER_CHOICE,
} from "../schemas/cause-feedback-schema";
import { CauseFieldError } from "./cause-field-error";
import { type CauseList, CauseOtherSelect } from "./cause-other-select";

type CauseRejectChoicesProps = {
  control: Control<CauseFormValues>;
  errors: FieldErrors<CauseFormValues>;
  choices: readonly CauseChoice[];
  list: CauseList;
  offerOther: boolean;
  words: CauseFeedbackWords;
  busy: boolean;
};

export function CauseRejectChoices(props: CauseRejectChoicesProps) {
  const { control, errors, choices, list, offerOther, words, busy } = props;
  const errorId = useId();
  const message = errors.choice?.message;
  const problem = message ? words.errors.choice : undefined;
  const otherProblem = errors.other ? words.errors.other : undefined;
  return (
    <Controller
      control={control}
      name="choice"
      render={({ field }) => {
        const radio = (value: string, label: ReactNode, key = value) => (
          <Checkbox
            key={key}
            type="radio"
            name={field.name}
            value={value}
            checked={field.value === value}
            onChange={() => !busy && field.onChange(value)}
            label={label}
          />
        );
        return (
          <fieldset
            aria-describedby={problem ? errorId : undefined}
            className="m-0 flex min-w-0 flex-col gap-stack-tight border-0 p-0"
          >
            <legend className="mb-stack-tight p-0 text-label">
              {words.reject.legend}
            </legend>
            {choices.map((choice) =>
              radio(
                choice.code,
                <span>
                  {choice.name}
                  <span className="text-text-muted">{choice.hint}</span>
                </span>,
              ),
            )}
            {offerOther ? radio(OTHER_CHOICE, words.reject.another) : null}
            {offerOther && field.value === OTHER_CHOICE ? (
              <Controller
                control={control}
                name="other"
                render={({ field: other }) => (
                  <CauseOtherSelect
                    list={list}
                    value={other.value}
                    error={otherProblem}
                    words={words.reject}
                    onChange={(value) => !busy && other.onChange(value)}
                  />
                )}
              />
            ) : null}
            {radio(NOT_SURE_CHOICE, words.reject.notSure)}
            {problem ? (
              <CauseFieldError id={errorId} message={problem} />
            ) : null}
          </fieldset>
        );
      }}
    />
  );
}
// O8's choice (O8 §4.2): a radio for each other cause of the issue, "Another cause" with its list, and "Not sure yet", in a fieldset.
