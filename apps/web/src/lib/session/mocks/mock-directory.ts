import type { components } from "@cellscribe/contracts";

type MeUser = components["schemas"]["MeUser"];

export const ORGANISATION = {
  id: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92",
  name: "Sample Telecom",
} as const;

export const MEMBER: MeUser = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  display_name: "Muhammad Aziz",
  email: "muhammad.aziz@example.com",
  locale: "en",
};

export const ORGANISATION_ADMIN: MeUser = {
  id: "019a6e8c-2f47-7b81-9d36-6a1e4c8b5f72",
  display_name: "Layla Haddad",
  email: "layla.haddad@example.com",
  locale: "en",
};

export interface MockWorkspace {
  id: string;
  name: string;
  time_zone: string;
}

export const NORTH: MockWorkspace = {
  id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
  name: "North region",
  time_zone: "Asia/Riyadh",
};

export const SOUTH: MockWorkspace = {
  id: "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35",
  name: "South region",
  time_zone: "Asia/Riyadh",
};

export const MOCK_WORKSPACES: readonly MockWorkspace[] = [NORTH, SOUTH];
// Mock only: the fixture people, organisation and workspaces, with the contract example's IDs (me-two-workspaces.yaml).
