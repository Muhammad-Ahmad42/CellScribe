import type { Resolver } from "react-hook-form";

import { issuesToErrors } from "@/lib/forms";

import { fileProblem } from "../lib/knowledge-files";
import type { KnowledgeKind, KnowledgeUpload } from "./knowledge-schema";

export const TITLE_MAX = 200;

export interface AddValues {
  title: string;
  kind: KnowledgeKind | "";
  file: File | null;
}

export type AddField = keyof AddValues;

export const ADD_DEFAULTS: AddValues = { title: "", kind: "", file: null };

export interface AddProblems {
  title: string;
  titleLong: string;
  kind: string;
  file: string;
  fileType: string;
  fileSize: string;
}

type Issue = { path: [AddField]; message: string; code: string };

export function checkAdd(values: AddValues, problems: AddProblems): Issue[] {
  const issues: Issue[] = [];
  const add = (field: AddField, message: string) =>
    issues.push({ path: [field], message, code: "invalid" });
  const title = values.title.trim();
  if (!title) add("title", problems.title);
  else if (title.length > TITLE_MAX) add("title", problems.titleLong);
  if (!values.kind) add("kind", problems.kind);
  const problem = values.file ? fileProblem(values.file) : null;
  if (!values.file) add("file", problems.file);
  else if (problem === "type") add("file", problems.fileType);
  else if (problem === "size") add("file", problems.fileSize);
  return issues;
}

export function addResolver(problems: AddProblems): Resolver<AddValues> {
  return (values) => {
    const issues = checkAdd(values, problems);
    if (!issues.length) return { values, errors: {} };
    return { values: {}, errors: issuesToErrors<AddValues>(issues) };
  };
}

export function toUpload(values: AddValues): KnowledgeUpload | null {
  if (!values.kind || !values.file) return null;
  return { title: values.title.trim(), kind: values.kind, file: values.file };
}
// D12's add form (D12 §6, §8): its values in React Hook Form, the checks run on submit, and the upload it becomes.
