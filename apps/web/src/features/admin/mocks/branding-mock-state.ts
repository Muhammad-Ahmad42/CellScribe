import { problemFixtures } from "@/lib/mock";
import { getMockControls, scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { MEMBER } from "@/lib/session/mocks/mock-directory";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type { Branding, BrandingUpdate } from "../schemas/branding-schema";
import type { BrandingRead, ChosenLogo } from "../services/branding-service";
import { brandingFixtures } from "./branding.fixtures";

export const BRANDING_SOURCE = "admin";

type Write = "logo" | "name" | "remove";

const FAILURES: Record<string, { error: unknown; on: readonly Write[] }> = {
  brandingConflict: { error: brandingFixtures.changed, on: ["logo", "name"] },
  brandingPartialSave: { error: problemFixtures.unavailable, on: ["name"] },
  brandingSaveError: {
    error: problemFixtures.unavailable,
    on: ["logo", "name"],
  },
  brandingSaveTimeout: { error: problemFixtures.timeout, on: ["logo", "name"] },
  brandingRateLimited: {
    error: problemFixtures.rateLimited,
    on: ["logo", "name"],
  },
  brandingSaveForbidden: {
    error: problemFixtures.forbidden,
    on: ["logo", "name"],
  },
  brandingLogoRefused: { error: brandingFixtures.logoRefused, on: ["logo"] },
  brandingRemoveFails: { error: problemFixtures.unavailable, on: ["remove"] },
};

const idempotency = createMockIdempotency<BrandingRead>();
const saved = new Map<string, Branding>();

function stored(workspaceId: string): Branding {
  const held = saved.get(workspaceId);
  if (held) return held;
  const empty = scenarioFor(BRANDING_SOURCE) === "empty";
  return structuredClone(
    empty ? brandingFixtures.nameOnly : brandingFixtures.withLogo,
  );
}

function canManage(): boolean {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  if (!role) return false;
  return capabilitiesOf(role, release, "workspace").includes("branding.manage");
}

function forRole(branding: Branding): Branding {
  if (canManage()) return { ...branding, allowed_actions: ["edit"] };
  const roles = CAPABILITY_GRANTS["branding.manage"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  const reason = `Needs the ${roles.join(" or ")} role.`;
  const withheld = { action: "edit", code: "missing_capability" as const };
  return {
    ...branding,
    allowed_actions: [],
    withheld_actions: [{ ...withheld, reason, required_roles: roles }],
  };
}

const answer = (branding: Branding): BrandingRead => ({
  branding: forRole(branding),
  version: `"${branding.version}"`,
});

export function mockBranding(workspaceId: string): BrandingRead {
  return answer(stored(workspaceId));
}

function guarded(
  workspaceId: string,
  write: Write,
  ifMatch: string | null,
): Branding {
  const failure = FAILURES[variantFor(BRANDING_SOURCE) ?? ""];
  if (failure?.on.includes(write)) throw structuredClone(failure.error);
  if (!canManage()) throw structuredClone(problemFixtures.forbidden);
  const current = stored(workspaceId);
  if (ifMatch !== `"${current.version}"`) {
    throw structuredClone(brandingFixtures.changed);
  }
  return current;
}

function keep(workspaceId: string, next: Branding): BrandingRead {
  const branding = { ...next, version: next.version + 1 };
  saved.set(workspaceId, branding);
  return answer(branding);
}

const urlOf = (workspaceId: string, version: number) =>
  `/v1/workspaces/${workspaceId}/branding/logo?version=${version}`;

export function saveMockName(
  workspaceId: string,
  body: BrandingUpdate,
  key: string,
  ifMatch: string | null,
): BrandingRead {
  return idempotency.run(key, body, () => {
    const current = guarded(workspaceId, "name", ifMatch);
    return keep(workspaceId, { ...current, display_name: body.display_name });
  });
}

export function uploadMockLogo(
  workspaceId: string,
  { file, width, height }: ChosenLogo,
  key: string,
  ifMatch: string | null,
): BrandingRead {
  const request = { name: file.name, size: file.size, width, height };
  return idempotency.run(key, request, () => {
    const current = guarded(workspaceId, "logo", ifMatch);
    const logo = {
      file_name: file.name,
      media_type: file.type === "image/jpeg" ? "image/jpeg" : "image/png",
      width_px: width,
      height_px: height,
      size_bytes: file.size,
      uploaded_at: new Date().toISOString(),
      uploaded_by: { id: MEMBER.id, name: MEMBER.display_name },
    } as const;
    const logo_url = urlOf(workspaceId, current.version + 1);
    return keep(workspaceId, { ...current, logo, logo_url });
  });
}

export function removeMockLogo(
  workspaceId: string,
  ifMatch: string | null,
): BrandingRead {
  const current = guarded(workspaceId, "remove", ifMatch);
  return keep(workspaceId, { ...current, logo: null, logo_url: null });
}

export function resetMockBranding(): void {
  idempotency.reset();
  saved.clear();
}
// Mock only: branding per workspace in memory, If-Match checked, keys replayed, the role's withheld edit and forced failures.
