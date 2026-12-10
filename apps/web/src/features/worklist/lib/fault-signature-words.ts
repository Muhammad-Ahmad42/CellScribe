import { faultFamilyValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { type PartWords, wordsOf } from "./worklist-words";

const forms = z.object({ one: z.string(), other: z.string() });

const FAMILIES = Object.fromEntries(
  faultFamilyValues.map((name) => [name, z.string()]),
) as Record<(typeof faultFamilyValues)[number], z.ZodMiniString>;

export const faultSignatureSchema = z.object({
  family: z.object(FAMILIES),
  cells: forms,
  times: forms,
  showing: forms,
  conditions: forms,
  disclosure: forms,
  ...wordsOf([
    "title",
    "line",
    "tableLabel",
    "familyLabel",
    "all",
    "rule",
    "kpis",
    "today",
    "ninety",
    "lastFired",
    "openIssues",
    "sampleIssue",
    "neverFired",
    "missingCount",
    "disclosureMissing",
    "panelTitle",
    "kpiColumn",
    "condition",
    "issuesHeading",
    "issuesLabel",
    "latestOnly",
    "noIssues",
    "issuesError",
    "emptyTitle",
    "emptyLine",
    "filteredTitle",
    "filteredLine",
    "clearFilter",
    "error",
    "partialLead",
    "partialLine",
    "staleLead",
    "staleLine",
    "issueName",
  ]).shape,
});

export type FaultSignatureWords = PartWords<
  z.infer<typeof faultSignatureSchema>
>;
// The Zod shape of D7's own words (D7 §8): the page, its table and panel, the counts' plural forms and the state copy.
