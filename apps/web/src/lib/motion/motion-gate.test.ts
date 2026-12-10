import { describe, expect, it, vi } from "vitest";

describe("Motion gate (P147)", () => {
  it("opens on the first interaction and stays open", async () => {
    vi.resetModules();
    const { motionWoken } = await import("./motion-gate");
    const opened = vi.fn();
    void motionWoken().then(opened);
    await Promise.resolve();
    expect(opened).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("keydown"));
    await motionWoken();
    expect(opened).toHaveBeenCalledOnce();
  });

  it("opens when a part must move without being asked", async () => {
    vi.resetModules();
    const { motionWoken, wakeMotion } = await import("./motion-gate");
    const opened = vi.fn();
    void motionWoken().then(opened);
    wakeMotion();
    await motionWoken();
    expect(opened).toHaveBeenCalledOnce();
  });
});
// Unit tests of the Motion gate: closed until the first interaction or an explicit wake, then open for good.
