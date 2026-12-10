import type { Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";

export interface IssueValues {
  ownerId: string;
}

export const ISSUE_DEFAULTS: IssueValues = { ownerId: "" };

export function issueResolver(problem: string): Resolver<IssueValues> {
  return (values) => {
    if (values.ownerId) return { values, errors: {} };
    const issue = { path: ["ownerId"], message: problem, code: "required" };
    return { values: {}, errors: issuesToErrors<IssueValues>([issue]) };
  };
}
// J16's code panel (J16 §8): the owner chosen in React Hook Form, and "Choose a person." when none is chosen.
