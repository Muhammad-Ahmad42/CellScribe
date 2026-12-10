import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { ChangeOption } from "../schemas/visits-schema";

const NONE = "none";

type PlanVisitChangeFieldProps = {
  value: string;
  changes: readonly ChangeOption[];
  error: string | undefined;
  words: VisitsFormWords;
  onChange: (changeId: string) => void;
};

export function PlanVisitChangeField(props: PlanVisitChangeFieldProps) {
  const { value, changes, error, words } = props;
  const options = [
    { value: NONE, label: words.change.first },
    ...changes.map((change) => ({
      value: change.id,
      label: [change.ticket_ref, change.summary].filter(Boolean).join(" · "),
    })),
  ];
  return (
    <Field label={words.change.label} help={words.change.help} error={error}>
      {(control) => (
        <Select
          {...control}
          options={options}
          value={value || NONE}
          onValueChange={(id) => props.onChange(id === NONE ? "" : id)}
        />
      )}
    </Field>
  );
}
// The plan form's Change (K13 §4, §8): the changes still waiting for their window, "Choose a change" first.
