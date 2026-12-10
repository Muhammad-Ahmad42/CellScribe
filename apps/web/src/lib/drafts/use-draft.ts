"use client";

import { useMemo, useSyncExternalStore } from "react";

import { type SessionScope, useMe, useSessionScope } from "@/lib/session";

import {
  type DraftKey,
  dropDraft,
  keepDraft,
  onDraftsChanged,
  readDraft,
} from "./draft-storage";

type Parser<T> = {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
};

function scopeName(scope: SessionScope | null): string {
  if (scope && "workspaceId" in scope) return `workspace ${scope.workspaceId}`;
  if (scope && "organisationId" in scope) {
    return `organisation ${scope.organisationId}`;
  }
  return "none";
}

function parse<T>(schema: Parser<T>, text: string | null): T | null {
  try {
    const result = schema.safeParse(text === null ? null : JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function useDraft<T>(form: string | null, schema: Parser<T>) {
  const user = useMe()?.user.id ?? null;
  const scope = scopeName(useSessionScope());
  const key = useMemo<DraftKey | null>(
    () => (user && form ? { user, scope, form } : null),
    [user, scope, form],
  );
  const text = useSyncExternalStore(
    onDraftsChanged,
    () => (key ? readDraft(key) : null),
    () => null,
  );
  const saved = useMemo(() => parse(schema, text), [schema, text]);
  return useMemo(
    () => ({
      saved,
      keep: (values: T) => key && keepDraft(key, JSON.stringify(values)),
      drop: () => key && dropDraft(key),
    }),
    [saved, key],
  );
}
// One form's draft (P35): what the person typed, read through its schema, kept on each change and dropped on save, send or cancel.
