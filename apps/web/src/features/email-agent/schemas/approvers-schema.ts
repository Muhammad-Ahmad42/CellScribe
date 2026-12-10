import {
  approvalSubjectTypeValues,
  type components,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { withheldSchema } from "./agent-settings-schema";

export type Approvers = components["schemas"]["Approvers"];
export type ApproverGroup = components["schemas"]["ApproverGroup"];
export type ApproversUpdate = components["schemas"]["ApproversUpdate"];
export type ApproverCandidate = components["schemas"]["ApproverCandidate"];
export type ApprovalSubject = components["schemas"]["ApprovalSubjectType"];

export const CARE_SUBJECT = "complaint_assignee";

const text = () => z.string().check(z.minLength(1));
const person = () => z.object({ id: z.uuid(), name: text() });

export const approversSchema = z.object({
  groups: z.array(
    z.object({
      subject_type: z.enum(approvalSubjectTypeValues),
      label: text(),
      default_label: text(),
      people: z.array(person()),
      editable: z.boolean(),
    }),
  ),
  complaint_assignees: z.array(person()),
  version: z.number(),
  allowed_actions: z.array(z.literal("edit")),
  withheld_actions: z.array(withheldSchema),
});

export const candidatesSchema = z.object({
  data: z.array(
    z.object({ user_id: z.uuid(), name: text(), role_label: text() }),
  ),
});

export interface PersonRow {
  userId: string;
}

export interface ApproversValues {
  groups: { subject: string; people: PersonRow[] }[];
  care: PersonRow[];
}

const rows = () => z.array(z.object({ userId: z.string() }));

function checkRows(
  people: readonly PersonRow[],
  path: (string | number)[],
  push: (message: string, at: (string | number)[]) => void,
) {
  const seen = new Set<string>();
  people.forEach(({ userId }, index) => {
    const at = [...path, index, "userId"];
    if (!userId) return push("personMissing", at);
    if (seen.has(userId)) return push(`personTwice:${userId}`, at);
    seen.add(userId);
  });
}

export const approversFormSchema = z
  .object({
    groups: z.array(z.object({ subject: z.string(), people: rows() })),
    care: rows(),
  })
  .check(
    z.superRefine((values, context) => {
      const push = (message: string, path: (string | number)[]) =>
        void context.issues.push({ code: "custom", message, path, input: "" });
      values.groups.forEach((group, index) =>
        checkRows(group.people, ["groups", index, "people"], push),
      );
      checkRows(values.care, ["care"], push);
    }),
  );

export function approversValuesOf(saved: Approvers): ApproversValues {
  return {
    groups: saved.groups
      .filter(({ editable }) => editable)
      .map((group) => ({
        subject: group.subject_type,
        people: group.people.map(({ id }) => ({ userId: id })),
      })),
    care: saved.complaint_assignees.map(({ id }) => ({ userId: id })),
  };
}

export function approversUpdateOf(values: ApproversValues): ApproversUpdate {
  return {
    rows: values.groups.map((group) => ({
      subject_type: group.subject as ApprovalSubject,
      user_ids: group.people.map(({ userId }) => userId),
    })),
    complaint_assignees: values.care.map(({ userId }) => userId),
  };
}
// J10's Approvers tab types and rules (J10 §6): the groups as the API answers, the form's rows, each row chosen once, and the PUT.
