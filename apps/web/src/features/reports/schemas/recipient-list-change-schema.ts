import type {
  ListChangeCreate,
  ListCreate,
  ListMember,
} from "./recipient-list-admin-schema";

export type Audience = ListCreate["audience"];

export interface ExistingRow {
  address: string;
  name: string | null;
  remove: boolean;
}

export interface NewRow {
  address: string;
  name: string;
}

export interface ListFormValues {
  name: string;
  audience: Audience;
  existing: ExistingRow[];
  added: NewRow[];
}

export const NAME_MIN = 2;
export const NAME_MAX = 80;
export const ADDRESS_MAX = 254;
export const MEMBER_NAME_MAX = 80;

export const emptyRow = (): NewRow => ({ address: "", name: "" });

export function createValues(): ListFormValues {
  return { name: "", audience: "internal", existing: [], added: [emptyRow()] };
}

export function editValues(
  name: string,
  members: ListMember[],
): ListFormValues {
  const existing = members.map(({ address, name: shown }) => ({
    address,
    name: shown,
    remove: false,
  }));
  return { name, audience: "internal", existing, added: [] };
}

const filled = (rows: NewRow[]) =>
  rows
    .filter((row) => row.address.trim() !== "")
    .map((row) => ({
      address: row.address.trim(),
      name: row.name.trim() === "" ? null : row.name.trim(),
    }));

export function createBody(values: ListFormValues): ListCreate {
  return {
    name: values.name.trim(),
    audience: values.audience,
    members: filled(values.added),
  };
}

export function changeBody(
  values: ListFormValues,
  original: string,
): ListChangeCreate {
  const name = values.name.trim();
  return {
    rename: name === original ? null : name,
    adds: filled(values.added),
    removes: values.existing
      .filter((row) => row.remove)
      .map((row) => row.address),
  };
}

export function changeCounts(values: ListFormValues, original: string | null) {
  const adds = values.added.filter((row) => row.address.trim() !== "").length;
  const removes = values.existing.filter((row) => row.remove).length;
  const renamed = original !== null && values.name.trim() !== original;
  return { adds, removes, renamed, any: adds + removes > 0 || renamed };
}
// The list form's values (J11 §4 item 7, §6): the name, the kind, kept and removed members and new rows, and the bodies they send.
