import { pickChoices, type StoredChoices } from "./stored-choices";

export type { StoredChoices };

export const TOOLBAR_STORAGE_KEY = "cellscribe-dev-toolbar";

export function readChoices(): StoredChoices {
  try {
    const raw = window.sessionStorage.getItem(TOOLBAR_STORAGE_KEY);
    return raw ? pickChoices(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function writeChoices(choices: StoredChoices): boolean {
  try {
    window.sessionStorage.setItem(TOOLBAR_STORAGE_KEY, JSON.stringify(choices));
    return true;
  } catch {
    return false;
  }
}

export function saveChoices(change: StoredChoices): StoredChoices {
  const next = { ...readChoices(), ...change };
  writeChoices(next);
  return next;
}

export function clearChoices(): void {
  try {
    window.sessionStorage.removeItem(TOOLBAR_STORAGE_KEY);
  } catch {
    return;
  }
}
// The toolbar's choices in session storage (06 §13, L8): one key, read field by field, never workspace data.
