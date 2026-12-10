import { afterEach, describe, expect, it, vi } from "vitest";

async function load(setting: string | undefined, mode: string) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", mode);
  if (setting === undefined) {
    vi.stubEnv("NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE", "");
    Reflect.deleteProperty(process.env, "NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE");
  } else {
    vi.stubEnv("NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE", setting);
  }
  return import("./data-source");
}

describe("the data source and the development pages' gate (06 §13)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("opens the development pages in a build set to mock", async () => {
    const config = await load("mock", "production");
    expect(config.DATA_SOURCE).toBe("mock");
    expect(config.DEV_PAGES_OPEN).toBe(true);
  });

  it("closes them in a live build", async () => {
    const config = await load("live", "production");
    expect(config.DATA_SOURCE).toBe("live");
    expect(config.DEV_PAGES_OPEN).toBe(false);
  });

  it("closes them in a production build with nothing set", async () => {
    const config = await load(undefined, "production");
    expect(config.DATA_SOURCE).toBe("mock");
    expect(config.DEV_PAGES_OPEN).toBe(false);
  });

  it("closes them when the setting is misspelt", async () => {
    const config = await load("Mock", "production");
    expect(config.DEV_PAGES_OPEN).toBe(false);
  });

  it("opens them in next dev with nothing set", async () => {
    const config = await load(undefined, "development");
    expect(config.DEV_PAGES_OPEN).toBe(true);
  });
});

describe("the build-time source of each service (06 §7)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("serves every source from its mock in a mock build, with no alias", async () => {
    const config = await load("mock", "production");
    expect(config.SOURCE_KEYS.map(config.sourceOf)).toEqual(
      Array(config.SOURCE_KEYS.length).fill("mock"),
    );
    expect(config.servesMockData()).toBe(true);
    expect(config.sourceAliases()).toEqual({});
  });

  it("serves every source over http in a live build, swapping each services folder", async () => {
    const config = await load("live", "production");
    expect(config.SOURCE_KEYS.map(config.sourceOf)).toEqual(
      Array(config.SOURCE_KEYS.length).fill("http"),
    );
    expect(config.servesMockData()).toBe(false);
    expect(config.sourceAliases()).toEqual({
      "@/lib/session/services/*.mock": "./src/lib/session/services/*.http.ts",
      "@/lib/realtime/services/*.mock": "./src/lib/realtime/services/*.http.ts",
      "@/features/approvals/services/*.mock":
        "./src/features/approvals/services/*.http.ts",
      "@/features/account/services/*.mock":
        "./src/features/account/services/*.http.ts",
      "@/features/analyses/services/*.mock":
        "./src/features/analyses/services/*.http.ts",
      "@/features/reports/services/*.mock":
        "./src/features/reports/services/*.http.ts",
      "@/features/worklist/services/*.mock":
        "./src/features/worklist/services/*.http.ts",
      "@/features/email-agent/services/*.mock":
        "./src/features/email-agent/services/*.http.ts",
      "@/features/field/services/*.mock":
        "./src/features/field/services/*.http.ts",
      "@/features/knowledge/services/*.mock":
        "./src/features/knowledge/services/*.http.ts",
      "@/features/workspaces/services/*.mock":
        "./src/features/workspaces/services/*.http.ts",
      "@/features/admin/services/*.mock":
        "./src/features/admin/services/*.http.ts",
      "@/lib/approvals/services/*.mock":
        "./src/lib/approvals/services/*.http.ts",
      "@/features/network/services/*.mock":
        "./src/features/network/services/*.http.ts",
      "@/features/changes/services/*.mock":
        "./src/features/changes/services/*.http.ts",
      "@/features/ask/services/*.mock": "./src/features/ask/services/*.http.ts",
      "@/features/manager/services/*.mock":
        "./src/features/manager/services/*.http.ts",
    });
  });

  it("builds development routes, page.dev.tsx, only where the development pages open", async () => {
    expect((await load("mock", "production")).PAGE_EXTENSIONS).toEqual([
      "dev.tsx",
      "tsx",
      "ts",
    ]);
    expect((await load("live", "production")).PAGE_EXTENSIONS).toEqual([
      "tsx",
      "ts",
    ]);
    expect((await load(undefined, "production")).PAGE_EXTENSIONS).toEqual([
      "tsx",
      "ts",
    ]);
  });
});

describe("the mock build's start check (06 §7)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses a real API address or an OIDC secret, naming the setting only", async () => {
    const config = await load("mock", "production");
    const refusal = config.startRefusal({
      CELLSCRIBE_API_URL: "https://api.example.test",
      CELLSCRIBE_OIDC_CLIENT_SECRET: "s3cret",
    });
    expect(refusal).toContain(
      "CELLSCRIBE_API_URL and CELLSCRIBE_OIDC_CLIENT_SECRET",
    );
    expect(refusal).not.toContain("s3cret");
  });

  it("starts with neither set, or with blank values", async () => {
    const config = await load("mock", "production");
    expect(config.startRefusal({})).toBeNull();
    expect(config.startRefusal({ CELLSCRIBE_API_URL: " " })).toBeNull();
  });

  it("never refuses a live build", async () => {
    const config = await load("live", "production");
    expect(
      config.startRefusal({ CELLSCRIBE_API_URL: "https://api.example.test" }),
    ).toBeNull();
  });
});
// Tests the data source, the development pages' gate and extensions, each service's source and alias, and the start check.
