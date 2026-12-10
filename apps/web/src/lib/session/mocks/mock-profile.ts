import type { components } from "@cellscribe/contracts";

type MeUser = components["schemas"]["MeUser"];

interface HeldProfile {
  name: string | null;
  version: number;
}

let held: HeldProfile = { name: null, version: 1 };

export const mockProfileVersion = (): number => held.version;

export function withMockProfile(user: MeUser): MeUser {
  return held.name ? { ...user, display_name: held.name } : user;
}

export function setMockProfileName(name: string): void {
  held = { name, version: held.version + 1 };
}

export function resetMockProfile(): void {
  held = { name: null, version: 1 };
}
// Mock only: the name J1 saved and the profile's version, so /v1/me answers with the new name and the PATCH checks its If-Match.
