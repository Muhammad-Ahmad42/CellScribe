import type { Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";
import * as z from "@/lib/zod";

import {
  ADDRESS_MAX,
  type ListFormValues,
  MEMBER_NAME_MAX,
  NAME_MAX,
  NAME_MIN,
  type NewRow,
} from "../schemas/recipient-list-change-schema";
import type { RecipientListWords } from "./recipient-list-words";

type Problems = RecipientListWords["problems"];
type Issue = { path: (string | number)[]; message: string; code: string };

const emailSchema = z.email();

function nameIssue(name: string, problems: Problems): string | null {
  const trimmed = name.trim();
  if (!trimmed) return problems.nameMissing;
  if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
    return problems.nameLength;
  }
  return null;
}

function addressIssue(
  address: string,
  taken: Set<string>,
  problems: Problems,
): string | null {
  const trimmed = address.trim();
  if (!trimmed) return problems.addressMissing;
  if (trimmed.length > ADDRESS_MAX) return problems.addressLong;
  if (!emailSchema.safeParse(trimmed).success) return problems.addressInvalid;
  if (taken.has(trimmed.toLocaleLowerCase())) return problems.addressTaken;
  return null;
}

function rowIssues(rows: NewRow[], held: string[], problems: Problems) {
  const taken = new Set(held.map((each) => each.toLocaleLowerCase()));
  const issues: Issue[] = [];
  rows.forEach((row, index) => {
    const message = addressIssue(row.address, taken, problems);
    if (message)
      issues.push({
        path: ["added", index, "address"],
        message,
        code: "invalid",
      });
    taken.add(row.address.trim().toLocaleLowerCase());
    if (row.name.trim().length > MEMBER_NAME_MAX) {
      issues.push({
        path: ["added", index, "name"],
        message: problems.memberNameLong,
        code: "invalid",
      });
    }
  });
  return issues;
}

export function checkList(values: ListFormValues, problems: Problems): Issue[] {
  const issues: Issue[] = [];
  const name = nameIssue(values.name, problems);
  if (name) issues.push({ path: ["name"], message: name, code: "invalid" });
  const held = values.existing.map((row) => row.address);
  issues.push(...rowIssues(values.added, held, problems));
  const kept = values.existing.filter((row) => !row.remove).length;
  const added = values.added.filter((row) => row.address.trim()).length;
  if (kept + added === 0) {
    issues.push({
      path: ["root", "members"],
      message: problems.noAddress,
      code: "invalid",
    });
  }
  return issues;
}

export function listResolver(problems: Problems): Resolver<ListFormValues> {
  return (values) => {
    const issues = checkList(values, problems);
    if (!issues.length) return { values, errors: {} };
    return { values: {}, errors: issuesToErrors<ListFormValues>(issues) };
  };
}
// The list form's rules (J11 §6): the name, each new address and name, no address twice, and at least one address left.
