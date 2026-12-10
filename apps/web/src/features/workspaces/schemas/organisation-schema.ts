import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Organisation = components["schemas"]["Organisation"];
export type OrganisationKind = components["schemas"]["OrganisationKind"];
export type OrganisationUpdate = components["schemas"]["OrganisationUpdate"];
export type WorkspaceCreate = components["schemas"]["WorkspaceCreate"];
export type WorkspaceCreated = components["schemas"]["WorkspaceCreated"];

export const organisationKindSchema = z.enum(["operator", "msp"]);

export const organisationSchema = z.object({
  id: z.uuid(),
  name: z.string().check(z.minLength(1)),
  kind: z.nullable(organisationKindSchema),
  country: z.nullable(z.string()),
  version: z.int(),
  workspace_count: z.int(),
  mailbox_domain: z.string().check(z.minLength(1)),
});

export const workspaceCreatedSchema = z.object({
  workspace: z.object({ id: z.uuid() }),
  mailbox: z.object({ address: z.string().check(z.minLength(1)) }),
});

export const etagOf = (version: number): string => `"${version}"`;
// The organisation and the created workspace as the API answers them, parsed with Zod at the service edge, and an ETag from a version.
