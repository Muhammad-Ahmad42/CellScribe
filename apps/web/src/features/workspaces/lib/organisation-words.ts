import * as z from "@/lib/zod";

import { word } from "./setup-words";

const organisationSchema = z.object({
  title: word,
  line: word,
  name: word,
  type: word,
  operator: word,
  operatorHelp: word,
  msp: word,
  mspHelp: word,
  country: word,
  countryPlaceholder: word,
  submit: word,
  save: word,
  saving: word,
  saved: word,
  loading: word,
  errorTitle: word,
  nameMissing: word,
  nameShort: word,
  nameLong: word,
  typeMissing: word,
  countryMissing: word,
  saveFailed: word,
  timeout: word,
  conflict: word,
});

export type OrganisationWords = z.infer<typeof organisationSchema>;

export const organisationWords = (
  read: (key: string) => unknown,
): OrganisationWords => organisationSchema.parse(read("organisation"));
// B2's words (B2 §6, §8): the labels, the field messages, the banners and the saved line, from the setup namespace.
