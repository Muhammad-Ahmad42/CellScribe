import { describe, expect, it } from "vitest";

import { createUnsavedStore } from "./unsaved-store";

describe("Unsaved-changes guard (06 §10)", () => {
  it("lets an action pass at once while no form holds input", async () => {
    const store = createUnsavedStore();
    expect(await store.getState().ask("leave")).toBe(true);
    expect(store.getState().asking).toBeNull();
  });

  it("asks while a form holds input, and gives the answer", async () => {
    const store = createUnsavedStore();
    store.getState().mark("note", true);
    const stay = store.getState().ask("signOut");
    expect(store.getState().asking).toBe("signOut");
    store.getState().answer(false);
    expect(await stay).toBe(false);
    expect(store.getState().passing).toBe(false);
    const go = store.getState().ask("switch");
    store.getState().answer(true);
    expect(await go).toBe(true);
    expect(store.getState().passing).toBe(true);
  });

  it("answers an unanswered question with staying when another is asked", async () => {
    const store = createUnsavedStore();
    store.getState().mark("note", true);
    const first = store.getState().ask("leave");
    const second = store.getState().ask("signOut");
    expect(await first).toBe(false);
    store.getState().answer(true);
    expect(await second).toBe(true);
  });

  it("guards again once the form that let go is clean, or the way out failed", () => {
    const store = createUnsavedStore();
    store.getState().mark("note", true);
    void store.getState().ask("signOut");
    store.getState().answer(true);
    store.getState().resume();
    expect(store.getState().passing).toBe(false);
    void store.getState().ask("leave");
    store.getState().answer(true);
    store.getState().mark("note", false);
    expect(store.getState().passing).toBe(false);
    expect(store.getState().dirty.size).toBe(0);
  });

  it("drops its question, as staying, when the form it is about is gone or clean", async () => {
    const store = createUnsavedStore();
    store.getState().mark("note", true);
    const asked = store.getState().ask("signOut");
    store.getState().mark("note", false);
    expect(await asked).toBe(false);
    expect(store.getState().asking).toBeNull();
    store.getState().answer(true);
    expect(store.getState().passing).toBe(false);
  });
});
// Unit tests of the guard's store: passing with nothing held, asking, one question at a time, and guarding again afterwards.
