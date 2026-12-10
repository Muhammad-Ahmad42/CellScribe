import { beforeEach, describe, expect, it, vi } from "vitest";

type Details = { pointerId?: number; buttons?: number; code?: string };

const fire = (name: string, details: Details = {}) =>
  window.dispatchEvent(Object.assign(new Event(name), details));

const MOUSE = { pointerId: 1, buttons: 1 };
const FINGER = { pointerId: 2, buttons: 1 };
const SPACE = { code: "Space" };

const microtasks = async () => {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
};
const task = () => new Promise((resolve) => setTimeout(resolve));

async function waitForEnd() {
  const { pressEnded } = await import("./press");
  const ended = vi.fn();
  void pressEnded().then(ended);
  await microtasks();
  return ended;
}

beforeEach(async () => {
  vi.resetModules();
  const { watchPress } = await import("./press");
  watchPress();
});

describe("Press", () => {
  it("has ended when nothing is held down", async () => {
    expect(await waitForEnd()).toHaveBeenCalledOnce();
  });

  it.each([
    ["pointerdown", "pointerup", MOUSE],
    ["pointerdown", "pointercancel", FINGER],
    ["keydown", "keyup", SPACE],
    ["keydown", "keyup", { code: "Enter" }],
  ])("ends a task after %s and %s, not before", async (start, end, held) => {
    fire(start, held);
    const ended = await waitForEnd();
    expect(ended).not.toHaveBeenCalled();
    fire(end, held);
    await microtasks();
    expect(ended).not.toHaveBeenCalled();
    await task();
    expect(ended).toHaveBeenCalledOnce();
  });

  it("is still on between letting go and the click's task", async () => {
    fire("pointerdown", MOUSE);
    fire("pointerup", MOUSE);
    const ended = await waitForEnd();
    expect(ended).not.toHaveBeenCalled();
    await task();
    expect(ended).toHaveBeenCalledOnce();
  });

  it("lasts until every pointer and key is let go", async () => {
    fire("keydown", { code: "Tab" });
    fire("keydown", SPACE);
    fire("pointerdown", FINGER);
    const ended = await waitForEnd();
    fire("keyup", { code: "Tab" });
    fire("pointerup", FINGER);
    await task();
    expect(ended).not.toHaveBeenCalled();
    fire("keyup", SPACE);
    await task();
    expect(ended).toHaveBeenCalledOnce();
  });

  it("goes on when a new press starts before the old one's task", async () => {
    fire("pointerdown", MOUSE);
    const ended = await waitForEnd();
    fire("pointerup", MOUSE);
    fire("pointerdown", MOUSE);
    await task();
    expect(ended).not.toHaveBeenCalled();
    fire("pointerup", MOUSE);
    await task();
    expect(ended).toHaveBeenCalledOnce();
  });

  it.each([
    ["the window loses focus", "blur", {}],
    ["a context menu opens", "contextmenu", {}],
    [
      "the pointer moves with no button down",
      "pointermove",
      { pointerId: 1, buttons: 0 },
    ],
  ])(
    "ends when %s, where the letting go is never seen",
    async (_, name, details) => {
      fire("pointerdown", MOUSE);
      const ended = await waitForEnd();
      fire(name, details);
      await task();
      expect(ended).toHaveBeenCalledOnce();
    },
  );

  it("goes on when a control inside the page loses focus", async () => {
    const button = document.body.appendChild(document.createElement("button"));
    fire("pointerdown", MOUSE);
    const ended = await waitForEnd();
    button.dispatchEvent(new Event("blur"));
    await task();
    expect(ended).not.toHaveBeenCalled();
    button.remove();
  });
});
// Unit tests of the press watch: every pointer and key let go, a task later so a click comes first, and never stuck where no end is seen.
