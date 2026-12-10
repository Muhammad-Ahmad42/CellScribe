import { afterEach, describe, expect, it, vi } from "vitest";

async function registerWith(environment: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE", "mock");
  for (const [name, value] of Object.entries(environment))
    vi.stubEnv(name, value);
  const { register } = await import("./instrumentation");
  return () => register();
}

describe("the server start check (06 §7)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stops a mock build that has a real API address", async () => {
    const start = await registerWith({
      NEXT_RUNTIME: "nodejs",
      CELLSCRIBE_API_URL: "https://api.example.test",
    });
    expect(start).toThrow(/refuses to start with CELLSCRIBE_API_URL/);
  });

  it("starts a mock build with no live settings", async () => {
    const start = await registerWith({ NEXT_RUNTIME: "nodejs" });
    expect(start).not.toThrow();
  });

  it("checks only once, in the Node.js runtime", async () => {
    const start = await registerWith({
      NEXT_RUNTIME: "edge",
      CELLSCRIBE_API_URL: "https://api.example.test",
    });
    expect(start).not.toThrow();
  });
});
// Tests that a mock build's server refuses to start with a real API address, once, in the Node.js runtime.
