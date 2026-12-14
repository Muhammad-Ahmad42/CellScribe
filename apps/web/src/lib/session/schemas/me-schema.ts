import { type Capability, CAPABILITIES } from "@/config/capabilities";
import { FLAG_NAMES } from "@/config/flags";
import { appError, reportError } from "@/lib/errors";
import * as z from "@/lib/zod";

const knownCapabilities: ReadonlySet<string> = new Set(CAPABILITIES);
const knownFlags: ReadonlySet<string> = new Set(FLAG_NAMES);

const isCapability = (name: string): name is Capability =>
  knownCapabilities.has(name);

const distinct = (values: readonly string[]) =>
  new Set(values).size === values.length;

function reportUnknown(kind: "capability" | "flag", name: string) {
  reportError(
    appError("defect", { title: `/v1/me named an unknown ${kind}: ${name}` }),
  );
}

function knownCapabilitiesOf(names: string[]): Capability[] {
  for (const name of names) {
    if (!isCapability(name)) reportUnknown("capability", name);
  }
  return names.filter(isCapability);
}

function knownFlagsOf(flags: Record<string, boolean>): Record<string, boolean> {
  const entries = Object.entries(flags).filter(([name]) => {
    if (!knownFlags.has(name)) reportUnknown("flag", name);
    return knownFlags.has(name);
  });
  return Object.fromEntries(entries);
}

const capabilitiesSchema = z.pipe(
  z
    .array(z.string())
    .check(z.refine(distinct, { message: "Each capability appears once." })),
  z.transform(knownCapabilitiesOf),
);

export const flagsSchema = z.pipe(
  z.record(z.string(), z.boolean()),
  z.transform(knownFlagsOf),
);

export const START_ROUTE = /^\/(?![/\\])[^\\\s]*$/;

export const meUserSchema = z.object({
  id: z.uuid(),
  display_name: z.string().check(z.minLength(1)),
  email: z.email(),
  locale: z.string().check(z.minLength(2)),
});

export const meOrganisationSchema = z.object({
  id: z.uuid(),
  name: z.string().check(z.minLength(1)),
  is_admin: z.boolean(),
  capabilities: capabilitiesSchema,
  flags: flagsSchema,
});

export const meWorkspaceSchema = z.object({
  id: z.uuid(),
  organisation_id: z.uuid(),
  name: z.string().check(z.minLength(1)),
  time_zone: z.string().check(z.minLength(1)),
  role: z.string().check(z.minLength(1)),
  capabilities: capabilitiesSchema,
  assigned_only: z.boolean(),
  flags: flagsSchema,
  start_route: z.string().check(z.regex(START_ROUTE)),
});

export const meSupportGrantSchema = z.object({
  workspace_id: z.uuid(),
  organisation_id: z.uuid(),
  workspace_name: z.string().check(z.minLength(1)),
  ends_at: z.iso.datetime({ offset: true }),
});

export const meSchema = z.object({
  user: meUserSchema,
  organisations: z.array(meOrganisationSchema),
  workspaces: z.array(meWorkspaceSchema),
  support_grants: z.array(meSupportGrantSchema),
});

export type MeParsed = z.infer<typeof meSchema>;
// The Zod schema of GET /v1/me (ADR 0009), matching the generated Me type; a name the web does not know is dropped and reported once.
