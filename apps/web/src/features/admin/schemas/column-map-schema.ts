import {
  columnMapAllowed_actionsValues,
  columnMapLast_fileOneOf0StateValues,
  columnTargetKindValues,
  type components,
  mappedColumnStateValues,
  rejectedRowReasonCodeValues,
  sourceKindValues,
  sourceTestReasonOneOf0CodeValues,
  sourceTestStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ColumnMap = components["schemas"]["ColumnMap"];
export type MappedColumn = components["schemas"]["MappedColumn"];
export type ColumnTarget = components["schemas"]["ColumnTarget"];
export type ColumnTargetKind = ColumnTarget["kind"];
export type ColumnMapUpdate = components["schemas"]["ColumnMapUpdate"];
export type ColumnAssignment = components["schemas"]["ColumnAssignment"];
export type SourceTest = components["schemas"]["SourceTest"];
export type SourceTestAccepted = components["schemas"]["SourceTestAccepted"];
export type TestRejectPage = components["schemas"]["TestRejectPage"];
export type TestRejectedRow = components["schemas"]["RejectedRow"];
export type FileLoadAccepted = components["schemas"]["FileLoadAccepted"];
export type Source = components["schemas"]["Source"];
export type SourcePage = components["schemas"]["SourcePage"];
export type SourceTab = Pick<Source, "id" | "kind" | "name"> & {
  last_file: { received_at: string } | null;
};
export type SourceTabs = { data: SourceTab[] };

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const count = () => z.nullable(z.int().check(z.gte(0)));
const person = z.object({ id: z.uuid(), name: text() });
const job = z.object({ id: z.uuid() });

const withheld = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

const target = z.object({
  kind: z.enum(columnTargetKindValues),
  slot: z.nullable(z.int()),
});

export const columnMapSchema = z.object({
  source_id: z.uuid(),
  version: z.int(),
  saved_at: z.nullable(instant()),
  saved_by: z.nullable(person),
  vendor_pack: z.nullable(z.object({ code: text(), label: text() })),
  last_file: z.nullable(
    z.object({
      file_id: z.uuid(),
      name: text(),
      received_at: instant(),
      state: z.enum(columnMapLast_fileOneOf0StateValues),
    }),
  ),
  columns: z.array(
    z.object({
      header: text(),
      example: z.nullable(z.string()),
      target: z.nullable(target),
      state: z.enum(mappedColumnStateValues),
      mapped_in_version: z.nullable(z.int()),
    }),
  ),
  allowed_actions: z.array(z.enum(columnMapAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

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
  reason: z.nullable(
    z.object({ code: z.enum(sourceTestReasonOneOf0CodeValues), text: text() }),
  ),
});

export const sourceTestAcceptedSchema = z.object({
  test: sourceTestSchema,
  job,
});

export const testRejectPageSchema = z.object({
  test_id: z.uuid(),
  file_name: text(),
  total: z.int().check(z.gte(0)),
  data: z.array(
    z.object({
      row: z.int(),
      column: text(),
      reason: z.object({
        code: z.enum(rejectedRowReasonCodeValues),
        text: text(),
      }),
    }),
  ),
  next_cursor: z.nullable(text()),
});

export const fileLoadAcceptedSchema = z.object({
  file_id: z.uuid(),
  load_id: z.uuid(),
  job,
});

export const sourceTabsSchema = z.object({
  data: z.array(
    z.looseObject({
      id: z.uuid(),
      kind: z.enum(sourceKindValues),
      name: text(),
      last_file: z.nullable(z.looseObject({ received_at: instant() })),
    }),
  ),
});
// J8's shapes from the contract: a source's column map, a test and its rejected rows, a load again, and the source tabs.
