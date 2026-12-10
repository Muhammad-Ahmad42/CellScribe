import { describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors/as-app-error";
import { createResourceStore } from "@/lib/store/create-resource-store";
import { createVersionPin } from "@/lib/store/version-pin";
import type { WriteOptions } from "@/lib/store/write";

function server() {
  const held = { version: 1, text: "First" };
  const etag = () => `"${held.version}"`;
  const store = createResourceStore(async () => ({
    data: { text: held.text },
    version: etag(),
  }));
  const save = vi.fn(async (text: string, options: WriteOptions) => {
    if (options.ifMatch !== etag()) throw appError("conflict", { status: 412 });
    held.version += 1;
    held.text = text;
    return { data: { text }, version: etag() };
  });
  return { held, store, save };
}

async function editing() {
  const { held, store, save } = server();
  await store.getState().load();
  const pin = createVersionPin(store);
  pin.hold();
  const write = (text: string) =>
    store.getState().write("save", (options) => save(text, options), {
      version: pin.version(),
      body: { text },
    });
  return { held, store, save, pin, write };
}

describe("an editor's pinned version (06 §6.4)", () => {
  it("a save after someone else's update is a conflict, not an overwrite", async () => {
    const { held, store, save, write } = await editing();
    held.version = 2;
    held.text = "Theirs";
    await store.getState().refresh();
    expect(store.getState().resource.version).toBe('"2"');
    const outcome = await write("Mine");
    expect(save.mock.calls[0]?.[1].ifMatch).toBe('"1"');
    expect(outcome).toMatchObject({ ok: false, error: { kind: "conflict" } });
    expect(held.text).toBe("Theirs");
  });

  it("follows the person's own other write, and never anyone else's", async () => {
    const { held, store, pin } = await editing();
    const ownWrite = async () => {
      const from = store.getState().resource.version;
      held.version += 1;
      await store.getState().refresh();
      pin.follow(from);
    };
    await ownWrite();
    expect(pin.version()).toBe('"2"');
    held.version = 3;
    await store.getState().refresh();
    await ownWrite();
    expect(store.getState().resource.version).toBe('"4"');
    expect(pin.version()).toBe('"2"');
  });

  it("after the conflict is shown, the pin advances and the save goes through", async () => {
    const { held, store, save, pin, write } = await editing();
    held.version = 2;
    await store.getState().refresh();
    await write("Mine");
    await pin.advance();
    const outcome = await write("Mine");
    expect(save.mock.calls[1]?.[1].ifMatch).toBe('"2"');
    expect(outcome.ok).toBe(true);
    expect(held.text).toBe("Mine");
  });

  it("keeps the old version when the reload after a conflict fails", async () => {
    const { store, pin } = await editing();
    const { resource } = store.getState();
    store.setState({ refresh: async () => undefined });
    await pin.advance();
    expect(pin.version()).toBe(resource.version);
  });

  it("a pin never held sends no version, so the API refuses the write", async () => {
    const { store } = server();
    await store.getState().load();
    const seen: (string | null)[] = [];
    await store.getState().write(
      "save",
      async (options) => {
        seen.push(options.ifMatch);
        return null;
      },
      { version: createVersionPin(store).version() },
    );
    expect(seen).toEqual([null]);
  });
});
// Unit tests of the pinned version: an update under an open editor is a 412, advanced only afterwards, and nothing is overwritten.
