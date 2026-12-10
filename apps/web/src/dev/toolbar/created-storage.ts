import {
  type MockCreated,
  mockCreated,
  onMockCreatedChanged,
  restoreMockCreated,
} from "@/lib/session/mocks/mock-created";

import { isRecord } from "./shape";

export const CREATED_STORAGE_KEY = "cellscribe-dev-created";

const isText = (value: unknown): value is string =>
  typeof value === "string" && value !== "";

function isCreated(value: unknown): value is MockCreated {
  if (!isRecord(value) || !isRecord(value.workspace)) return false;
  const { id, name, time_zone: zone } = value.workspace;
  return [value.mailbox, id, name, zone].every(isText);
}

function readCreated(): MockCreated[] {
  try {
    const raw = window.sessionStorage.getItem(CREATED_STORAGE_KEY);
    const stored: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(stored) ? stored.filter(isCreated) : [];
  } catch {
    return [];
  }
}

function writeCreated(created: readonly MockCreated[]): void {
  try {
    if (created.length === 0) {
      window.sessionStorage.removeItem(CREATED_STORAGE_KEY);
      return;
    }
    const text = JSON.stringify(created);
    window.sessionStorage.setItem(CREATED_STORAGE_KEY, text);
  } catch {
    return;
  }
}

let stop: (() => void) | null = null;

export function keepMockCreated(): void {
  if (typeof window === "undefined") return;
  restoreMockCreated(readCreated());
  stop?.();
  stop = onMockCreatedChanged(() => writeCreated(mockCreated()));
}
// Keeps the workspaces the mock created in this tab's session storage (06d L8) over a full load; sign-out empties it. Mock builds only.
