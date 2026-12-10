import type { components } from "@cellscribe/contracts";

type Schemas = components["schemas"];

export type ChangeDetail = Schemas["ChangeDetail"];
export type ChangeCell = Schemas["ChangeCell"];
export type ChangeVerdictState = Schemas["ChangeVerdictState"];
export type ChangeVerdict = Schemas["ChangeVerdict"];
export type Verification = Schemas["Verification"];
export type VerificationRef = Schemas["VerificationRef"];
export type VerificationKpi = Schemas["VerificationKpi"];
export type VerificationCell = Schemas["VerificationCell"];
export type VerificationSeries = Schemas["VerificationSeries"];
export type VerificationResult = Schemas["VerificationResult"];
export type VerificationRerunAccepted = Schemas["VerificationRerunAccepted"];
export type FieldResult = Schemas["FieldResult"];
export type FieldPointResult = Schemas["FieldPointResult"];
export type WithheldAction = Schemas["WithheldAction"];
export type PersonRef = Schemas["PersonRef"];
export type KpiRef = Schemas["KpiRef"];

export type VerificationView = "chart" | "table";
// D10's types, taken from the generated contract (Part B, W87): the change, its verdicts, their rows, series and field results.
