"use client";

import { type RefObject, useState } from "react";
import type { UseFieldArrayReturn, UseFormReturn } from "react-hook-form";

import { fillTemplate } from "@/lib/format";

import { nameOfPerson } from "../lib/invite-rows";
import type { InviteWords } from "../lib/invite-words";
import {
  emptyPerson,
  type InviteValues,
  MAX_PEOPLE,
} from "../schemas/invite-people-schema";

type RowsOptions = {
  form: UseFormReturn<InviteValues>;
  array: UseFieldArrayReturn<InviteValues, "people">;
  words: InviteWords;
  workspaceId: string | null;
  addButton: RefObject<HTMLButtonElement | null>;
};

export function useInviteRows(options: RowsOptions) {
  const { form, array, words, workspaceId, addButton } = options;
  const [announced, setAnnounced] = useState("");
  const focusEmail = (row: number) =>
    requestAnimationFrame(() => form.setFocus(`people.${row}.email`));
  const add = () => {
    const row = array.fields.length;
    if (row >= MAX_PEOPLE) return;
    array.append(emptyPerson(workspaceId));
    setAnnounced(fillTemplate(words.added, { n: row + 1 }));
    focusEmail(row);
  };
  const remove = (row: number) => {
    const email = form.getValues(`people.${row}.email`);
    array.remove(row);
    const name = nameOfPerson(email, row, words.removed, words.removedPerson);
    setAnnounced(name);
    if (row < array.fields.length - 1) focusEmail(row);
    else requestAnimationFrame(() => addButton.current?.focus());
  };
  return { add, remove, announced, full: array.fields.length >= MAX_PEOPLE };
}
// O12's "Add a person" and "Remove" (O12 §7): focus moves to the new or next row's address, else to "Add a person"; each is announced.
