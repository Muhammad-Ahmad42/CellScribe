import { DRAFT_LIFE_MS, DRAFTS_CAP_CHARS } from "@/config/drafts";
import { now } from "@/lib/clock";

import { isStoredDrafts, type StoredDraft } from "./stored-drafts";

const STORAGE_KEY = "cellscribe-drafts";

export type DraftKey = { user: string; scope: string; form: string };

const listeners = new Set<() => void>();

const same = (one: DraftKey, two: DraftKey) =>
  one.user === two.user && one.scope === two.scope && one.form === two.form;

function load(): StoredDraft[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const stored: unknown = raw ? JSON.parse(raw) : [];
    if (!isStoredDrafts(stored)) return [];
    return stored.filter(({ at }) => now() - at < DRAFT_LIFE_MS);
  } catch {
    return [];
  }
}

function save(drafts: StoredDraft[]) {
  const kept = [...drafts];
  let text = JSON.stringify(kept);
  while (text.length > DRAFTS_CAP_CHARS && kept.length > 0) {
    kept.shift();
    text = JSON.stringify(kept);
  }
  try {
    if (kept.length > 0) window.sessionStorage.setItem(STORAGE_KEY, text);
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  } finally {
    for (const listener of listeners) listener();
  }
}

export function readDraft(key: DraftKey): string | null {
  const draft = load().find((each) => same(each, key));
  return draft ? draft.values : null;
}

export function keepDraft(key: DraftKey, values: string) {
  const rest = load().filter((each) => !same(each, key));
  save([...rest, { ...key, at: now(), values }]);
}

export function dropDraft(key: DraftKey) {
  const all = load();
  const rest = all.filter((each) => !same(each, key));
  if (rest.length < all.length) save(rest);
}

const anyStored = () => {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
};

export function dropAllDrafts() {
  if (anyStored()) save([]);
}

export function dropOthersDrafts(user: string) {
  if (anyStored()) save(load().filter((each) => each.user === user));
}

export function onDraftsChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
// Unsent drafts in this tab's session storage (P35; 0009 C14): per user, scope and form, with a life and a cap; the oldest go first.
