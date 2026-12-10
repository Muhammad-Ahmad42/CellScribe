import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DRAFT_LIFE_MS, DRAFTS_CAP_CHARS } from "@/config/drafts";

import {
  dropAllDrafts,
  dropDraft,
  dropOthersDrafts,
  keepDraft,
  readDraft,
} from "./draft-storage";

const key = (form: string, user = "aziz", scope = "workspace north") => ({
  user,
  scope,
  form,
});

const START = Date.parse("2026-11-18T05:40:00Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => vi.useRealTimers());

describe("Drafts in the tab (P35; 0009 C14)", () => {
  it("keeps one draft per user, scope and form", () => {
    keepDraft(key("note 1"), "one");
    keepDraft(key("note 1", "layla"), "hers");
    keepDraft(key("note 1", "aziz", "workspace south"), "south");
    keepDraft(key("note 1"), "two");
    expect(readDraft(key("note 1"))).toBe("two");
    expect(readDraft(key("note 1", "layla"))).toBe("hers");
    expect(readDraft(key("note 1", "aziz", "workspace south"))).toBe("south");
    expect(readDraft(key("note 2"))).toBeNull();
  });

  it("drops one draft, another user's, and all of them", () => {
    keepDraft(key("note 1"), "one");
    keepDraft(key("note 2"), "two");
    keepDraft(key("note 1", "layla"), "hers");
    dropDraft(key("note 1"));
    expect(readDraft(key("note 1"))).toBeNull();
    dropOthersDrafts("aziz");
    expect(readDraft(key("note 1", "layla"))).toBeNull();
    expect(readDraft(key("note 2"))).toBe("two");
    dropAllDrafts();
    expect(readDraft(key("note 2"))).toBeNull();
    expect(window.sessionStorage.length).toBe(0);
  });

  it("leaves nothing in the tab after sign-out or another sign-in, ended and unreadable drafts included", () => {
    keepDraft(key("note 1", "layla"), "hers");
    vi.setSystemTime(START + DRAFT_LIFE_MS + 1);
    dropOthersDrafts("aziz");
    expect(window.sessionStorage.length).toBe(0);
    window.sessionStorage.setItem("cellscribe-drafts", "not json");
    dropAllDrafts();
    expect(window.sessionStorage.length).toBe(0);
  });

  it("forgets a draft at the end of its life", () => {
    keepDraft(key("note 1"), "one");
    vi.setSystemTime(START + DRAFT_LIFE_MS - 1);
    expect(readDraft(key("note 1"))).toBe("one");
    vi.setSystemTime(START + DRAFT_LIFE_MS);
    expect(readDraft(key("note 1"))).toBeNull();
  });

  it("stays under its cap by dropping the oldest, and keeps none over the cap", () => {
    const half = "x".repeat(DRAFTS_CAP_CHARS / 2 - 200);
    keepDraft(key("note 1"), half);
    keepDraft(key("note 2"), half);
    keepDraft(key("note 3"), half);
    expect(readDraft(key("note 1"))).toBeNull();
    expect(readDraft(key("note 2"))).toBe(half);
    expect(readDraft(key("note 3"))).toBe(half);
    keepDraft(key("note 4"), "x".repeat(DRAFTS_CAP_CHARS));
    expect(readDraft(key("note 4"))).toBeNull();
  });

  it("reads nothing from storage it cannot trust", () => {
    window.sessionStorage.setItem("cellscribe-drafts", "{not json");
    expect(readDraft(key("note 1"))).toBeNull();
    window.sessionStorage.setItem("cellscribe-drafts", '[{"user":1}]');
    expect(readDraft(key("note 1"))).toBeNull();
  });

  it("survives a browser that refuses storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() => keepDraft(key("note 1"), "one")).not.toThrow();
    vi.restoreAllMocks();
  });
});
// Unit tests of the drafts' storage: the key, the clearing rules, the life, the cap, and storage that is broken or refused.
