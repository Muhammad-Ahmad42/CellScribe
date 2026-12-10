import { PasswordRules } from "@/components/ui/password-rules";

import { type RuleId, type RuleInput, ruleList } from "../lib/password-checks";
import type { PasswordWords } from "../lib/password-words";

type PasswordRuleListProps = {
  id: string;
  ids: readonly RuleId[];
  input: RuleInput;
  words: PasswordWords;
  submitted: boolean;
};

export function PasswordRuleList({
  id,
  ids,
  input,
  words,
  submitted,
}: PasswordRuleListProps) {
  return (
    <PasswordRules
      id={id}
      rules={ruleList(ids, input, words, submitted)}
      statusWords={words.status}
      allMetMessage={words.allMet}
    />
  );
}
// The rules under a password field (A2 §4, A5 §4): each as met, not met, or failed after a submit, from the live values.
