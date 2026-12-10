import type {
  Organisation,
  OrganisationUpdate,
} from "../schemas/organisation-schema";
import type {
  OrganisationDetailsValues,
  OrganisationField,
  OrganisationProblem,
} from "../schemas/organisation-details-schema";
import type { OrganisationWords } from "./organisation-words";

export const FIELD_ORDER: readonly OrganisationField[] = [
  "name",
  "kind",
  "country",
];

export function valuesOf(
  organisation: Organisation,
): OrganisationDetailsValues {
  return {
    name: organisation.name,
    kind: organisation.kind ?? "",
    country: organisation.country ?? "",
  };
}

export function typedIn(
  values: OrganisationDetailsValues,
  baseline: OrganisationDetailsValues,
): Partial<OrganisationDetailsValues> {
  const typed = FIELD_ORDER.filter(
    (field) => values[field].trim() !== baseline[field].trim(),
  );
  return Object.fromEntries(typed.map((field) => [field, values[field]]));
}

export function changesOf(
  values: OrganisationDetailsValues,
  organisation: Organisation,
): OrganisationUpdate {
  const name = values.name.trim();
  const update: OrganisationUpdate = {};
  if (name !== organisation.name) update.name = name;
  if (values.kind !== (organisation.kind ?? "")) {
    update.kind = values.kind === "msp" ? "msp" : "operator";
  }
  if (values.country !== (organisation.country ?? "")) {
    update.country = values.country;
  }
  return update;
}

export function messageFor(
  message: string | undefined,
  words: OrganisationWords,
): string | undefined {
  if (!message) return undefined;
  const known: Record<OrganisationProblem, string> = {
    nameMissing: words.nameMissing,
    nameShort: words.nameShort,
    nameLong: words.nameLong,
    typeMissing: words.typeMissing,
    countryMissing: words.countryMissing,
  };
  return known[message as OrganisationProblem] ?? message;
}
// B2's form helpers (B2 §6, §7): the values of an organisation, the fields a person changed, the update, and a message in words.
