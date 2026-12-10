import {
  approvalStateValues,
  type components,
  recipientListAudienceValues,
  recipientListChangeStateValues,
  recipientListStatusValues,
  recipientListUseKindValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

type Schemas = components["schemas"];
export type ListRow = Schemas["RecipientList"];
export type ListRowPage = Schemas["RecipientListPage"];
export type ListDetail = Schemas["RecipientListDetail"];
export type ListChange = Schemas["RecipientListChange"];
export type ListMember = Schemas["RecipientListMember"];
export type ListMemberPage = Schemas["RecipientListMemberPage"];
export type ListCreate = Schemas["RecipientListCreate"];
export type ListChangeCreate = Schemas["RecipientListChangeCreate"];
export type ListUse = Schemas["RecipientListUse"];
export type ListLastChange = Schemas["RecipientListLastChange"];
export type ListDecision = Schemas["ApprovalDecision"];
export type Withheld = Schemas["WithheldAction"];

const text = z.string().check(z.minLength(1));
const instant = z.string();
const person = z.object({ id: z.uuid(), name: z.string() });
const changeActions = z.array(z.enum(["approve", "reject", "withdraw"]));
const memberInput = z.object({ address: text, name: z.nullable(z.string()) });

const withheld = z.object({
  action: z.string(),
  code: z.enum(withheldActionCodeValues),
  reason: z.string(),
  required_roles: z.array(z.string()),
});

const use = z.object({
  kind: z.enum(recipientListUseKindValues),
  id: z.nullable(z.uuid()),
  label: text,
});

const lastChange = z.object({
  applied_at: instant,
  proposed_by: person,
  approved_by: person,
});

const pending = z.object({
  id: z.uuid(),
  approval_id: z.uuid(),
  proposed_by: person,
  requested_at: instant,
  allowed_actions: changeActions,
});

const rowShape = {
  id: z.uuid(),
  name: text,
  audience: z.enum(recipientListAudienceValues),
  status: z.enum(recipientListStatusValues),
};

export const listRowPageSchema = z.object({
  data: z.array(
    z.object({
      ...rowShape,
      member_count: z.optional(z.int()),
      used_by: z.optional(z.array(use)),
      pending_change: z.optional(z.nullable(pending)),
      last_change: z.optional(z.nullable(lastChange)),
      version: z.optional(z.int()),
      allowed_actions: z.optional(z.array(z.literal("edit"))),
      withheld_actions: z.optional(z.array(withheld)),
    }),
  ),
  next_cursor: z.nullable(text),
  total: z.optional(z.int()),
  withheld_actions: z.optional(z.array(withheld)),
});

export const listChangeSchema = z.object({
  id: z.uuid(),
  list_id: z.uuid(),
  list_name: text,
  state: z.enum(recipientListChangeStateValues),
  base_version: z.int(),
  rename: z.nullable(z.object({ from: text, to: text })),
  adds: z.array(memberInput),
  removes: z.array(text),
  proposed_by: person,
  requested_at: instant,
  closed_at: z.nullable(instant),
  content_hash: text,
  approval: z.object({
    id: z.uuid(),
    status: z.enum(approvalStateValues),
    decided_by: z.nullable(person),
    decided_at: z.nullable(instant),
    reason_label: z.nullable(z.string()),
    approver_count: z.int(),
  }),
  allowed_actions: changeActions,
  withheld_actions: z.array(withheld),
});

export const listDetailSchema = z.object({
  ...rowShape,
  member_count: z.int(),
  used_by: z.array(use),
  change: z.nullable(listChangeSchema),
  last_change: z.nullable(lastChange),
  version: z.int(),
  allowed_actions: z.array(z.literal("edit")),
  withheld_actions: z.array(withheld),
});

export const listMemberPageSchema = z.object({
  data: z.array(
    z.object({
      address: text,
      name: z.nullable(z.string()),
      added_at: instant,
      opted_out: z.boolean(),
    }),
  ),
  next_cursor: z.nullable(text),
});
// The Zod shapes of J11's reads (contract Part C): the list page with its optional new fields, one list, its members and a change.
