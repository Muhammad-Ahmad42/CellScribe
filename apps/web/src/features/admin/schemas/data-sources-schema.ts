import {
  type components,
  mailboxKindValues,
  mailboxStateValues,
  sourceAllowed_actionsValues,
  sourceKindValues,
  sourceLastFileStateValues,
  sourceStateValues,
  sourceTestStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Source = components["schemas"]["Source"];
export type SourcePage = components["schemas"]["SourcePage"];
export type SourceUpdate = components["schemas"]["SourceUpdate"];
export type SourceTest = components["schemas"]["SourceTest"];
export type SourceLastFile = components["schemas"]["SourceLastFile"];
export type SourceTestAccepted = components["schemas"]["SourceTestAccepted"];
export type SourceState = Source["state"];
export type SourceAction = Source["allowed_actions"][number];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const count = () => z.nullable(z.number());
const personRef = z.object({ id: z.uuid(), name: text() });

const withheld = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

const lastFile = z.object({
  file_id: z.uuid(),
  name: text(),
  received_at: instant(),
  uploaded_by: z.nullable(personRef),
  load_id: z.nullable(z.uuid()),
  state: z.enum(sourceLastFileStateValues),
  health_score: count(),
  reason: z.nullable(z.string()),
});

const reasonCodes = [
  "no_cell_column",
  "no_date_column",
  "no_kpi_column",
  "file_unreadable",
] as const;

export const sourceTestSchema = z.object({
  id: z.uuid(),
  draft: z.boolean(),
  state: z.enum(sourceTestStateValues),
  step: z.nullable(
    z.enum(["checking_file", "checking_columns", "reading_rows"]),
  ),
  started_at: instant(),
  finished_at: z.nullable(instant()),
  file_name: text(),
  columns_found: count(),
  columns_mapped: count(),
  rows_read: count(),
  rows_rejected: count(),
  cells: count(),
  days: z.nullable(z.object({ first: z.iso.date(), last: z.iso.date() })),
  reason: z.nullable(z.object({ code: z.enum(reasonCodes), text: text() })),
});

const mailbox = z.object({
  id: z.uuid(),
  address: z.email(),
  kind: z.enum(mailboxKindValues),
  state: z.enum(mailboxStateValues),
  state_since: instant(),
  last_received_at: z.nullable(instant()),
});

export const sourceSchema = z.object({
  id: z.uuid(),
  kind: z.enum(sourceKindValues),
  name: text(),
  state: z.enum(sourceStateValues),
  paused_at: z.nullable(instant()),
  paused_by: z.nullable(personRef),
  usual_arrival: z.nullable(z.string().check(z.regex(/^\d{2}:\d{2}$/))),
  last_file: z.nullable(lastFile),
  last_test: z.nullable(sourceTestSchema),
  mailbox: z.nullable(mailbox),
  version: z.number(),
  allowed_actions: z.array(z.enum(sourceAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

export const sourcePageSchema = z.object({
  data: z.array(sourceSchema),
  next_cursor: z.nullable(z.string()),
  stale: z.nullable(
    z.object({ last_file_at: instant(), usual_at: z.nullable(z.string()) }),
  ),
  partial: z.nullable(z.array(z.enum(sourceKindValues))),
});

export const sourceTestAcceptedSchema = z.object({
  test: sourceTestSchema,
  job: z.object({ id: text() }),
});
// J7's source shapes (J7 §6; contract Part B): the sources page, one source and a test's 202, checked by Zod at the service edge.
