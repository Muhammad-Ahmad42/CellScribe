import type { PasswordRule } from "@/components/ui/password-rules";

import type { PasswordWords } from "./password-words";

export const MIN_PASSWORD_LENGTH = 12;

export type RuleId = "length" | "notEmail" | "match";

export interface RuleInput {
  password: string;
  confirm: string;
  email: string;
}

export function ruleMet(id: RuleId, input: RuleInput): boolean {
  const { password, confirm, email } = input;
  if (id === "length") return password.length >= MIN_PASSWORD_LENGTH;
  if (id === "notEmail") {
    return password !== "" && password.toLowerCase() !== email.toLowerCase();
  }
  return confirm !== "" && confirm === password;
}

export function unmetRules(ids: readonly RuleId[], input: RuleInput): RuleId[] {
  return ids.filter((id) => !ruleMet(id, input));
}

export function ruleList(
  ids: readonly RuleId[],
  input: RuleInput,
  words: PasswordWords,
  submitted: boolean,
): PasswordRule[] {
  return ids.map((id) => {
    const met = ruleMet(id, input);
    const status = met ? "met" : submitted ? "failed" : "unmet";
    return { id, label: words.rules[id], status };
  });
}
// The password rules shown as you type (A2 §6, A5 §6): length, not the email address and, on A5, both entries match.
