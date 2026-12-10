import * as z from "@/lib/zod";

import { word } from "./setup-words";

const workspaceSchema = z.object({
  title: word,
  lineOperator: word,
  lineMsp: word,
  name: word,
  namePlaceholder: word,
  nameHelp: word,
  operator: word,
  operatorHelp: word,
  region: word,
  regionPlaceholder: word,
  regionHelp: word,
  timeZone: word,
  timeZonePlaceholder: word,
  timeZoneHelp: word,
  mailbox: word,
  mailboxPlaceholder: word,
  mailboxEmpty: word,
  mailboxHelp: word,
  submit: word,
  creating: word,
  loading: word,
  errorTitle: word,
  nameMissing: word,
  nameLength: word,
  operatorMissing: word,
  operatorLength: word,
  regionMissing: word,
  regionLength: word,
  timeZoneMissing: word,
  mailboxMissing: word,
  mailboxPattern: word,
  mailboxTaken: word,
  createFailed: word,
  timeout: word,
});

export type WorkspaceFormWords = z.infer<typeof workspaceSchema>;

export const workspaceFormWords = (
  read: (key: string) => unknown,
): WorkspaceFormWords => workspaceSchema.parse(read("workspace"));
// B3's words (B3 §6, §8): the five fields with their help, the field messages and the banners, from the setup namespace.
