import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { otherCauses } from "../lib/cause-choices";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { againLine } from "../lib/cause-verdict";
import type { Issue, IssueCause } from "../lib/worklist-types";
import type { CauseFormValues } from "../schemas/cause-feedback-schema";
import { CauseFeedbackCause } from "./cause-feedback-cause";
import type { CauseList } from "./cause-other-select";
import { CauseRejectChoices } from "./cause-reject-choices";

type CauseRejectFormProps = {
  fields: UseFormReturn<CauseFormValues>;
  issue: Issue;
  cause: IssueCause;
  own: CauseFeedbackWords;
  zone: string;
  list: CauseList;
  busy: boolean;
};

export function CauseRejectForm(props: CauseRejectFormProps) {
  const { fields, issue, cause, own, zone, list, busy } = props;
  const { errors } = fields.formState;
  const choices = otherCauses(issue, cause, own);
  const offerOther = list.kind !== "ready" || list.options.length > 0;
  const again = againLine(cause.label, own, zone);
  return (
    <>
      <CauseFeedbackCause label={own.suggested} cause={cause} own={own} />
      <CauseRejectChoices
        control={fields.control}
        errors={errors}
        choices={choices}
        list={list}
        offerOther={offerOther}
        words={own}
        busy={busy}
      />
      <Field
        label={own.reject.note}
        labelEnd={
          <span className="text-meta text-text-muted">
            {own.reject.optional}
          </span>
        }
        error={errors.note ? own.errors.note : undefined}
      >
        {(control) => (
          <Textarea
            {...control}
            {...fields.register("note")}
            readOnly={busy}
            placeholder={own.reject.placeholder}
            className="in-data-[theme^=light]:placeholder:text-[color:revert]"
          />
        )}
      </Field>
      <p className="m-0 text-meta text-text-muted">{own.help}</p>
      {again ? (
        <p className="m-0 text-secondary text-text-muted">{again}</p>
      ) : null}
    </>
  );
}
// O8's reject form (O8 §4.2): what was suggested, the choice of the right cause, an optional note, and what the answer is used for.
