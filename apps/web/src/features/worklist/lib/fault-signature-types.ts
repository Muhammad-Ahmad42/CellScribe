import type { components } from "@cellscribe/contracts";

type Schemas = components["schemas"];

export type SignatureRule = Schemas["FaultSignature"];
export type SignaturePage = Schemas["FaultSignaturePage"];
export type SignatureFamily = Schemas["FaultFamily"];
export type SignatureIssue = Schemas["SignatureIssue"];
export type SignatureIssuePage = Schemas["SignatureIssuePage"];

export type SignatureSort =
  | "-fired_cells_today"
  | "fired_cells_today"
  | "-fired_90d"
  | "fired_90d"
  | "-last_fired_day"
  | "last_fired_day"
  | "name"
  | "-name";

export type SignatureQuery = {
  family: SignatureFamily | null;
  sort: SignatureSort;
  limit: number;
  cursor?: string | null;
};

export type SignatureIssueQuery = {
  limit: number;
  cursor?: string | null;
};
// The fault signatures' contract types (D7) under short names, and the queries its services take.
