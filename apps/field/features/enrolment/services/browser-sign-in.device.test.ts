import { toBase64Url } from "../lib/base64url";
import type { FieldConfig } from "../schemas/field-config";

import { signInWithBrowser } from "./browser-sign-in.device";

type PromptResult = { type: string; params?: Record<string, string> };

const mockAuth = {
  prompt: jest.fn<Promise<PromptResult>, []>(),
  exchange: jest.fn(),
  requests: [] as Record<string, unknown>[],
};

jest.mock("expo-auth-session", () => ({
  Prompt: { Login: "login" },
  makeRedirectUri: ({ scheme, path }: { scheme: string; path: string }) =>
    `${scheme}://${path}`,
  fetchDiscoveryAsync: async () => ({ tokenEndpoint: "https://id/token" }),
  exchangeCodeAsync: (...args: unknown[]) => mockAuth.exchange(...args),
  AuthRequest: class {
    clientId: string;
    redirectUri: string;
    codeVerifier = "verifier-1";
    constructor(config: { clientId: string; redirectUri: string }) {
      mockAuth.requests.push(config);
      this.clientId = config.clientId;
      this.redirectUri = config.redirectUri;
    }
    promptAsync() {
      return mockAuth.prompt();
    }
  },
}));

const config: FieldConfig = {
  server_name: "CellScribe",
  issuer: "https://sign-in.example.com/realms/cellscribe",
  client_id: "cellscribe-field",
  min_app_version: "1.0.0",
};

const idToken = `h.${toBase64Url(new TextEncoder().encode('{"name":"Hamza Qureshi"}'))}.s`;

beforeEach(() => {
  mockAuth.prompt.mockReset();
  mockAuth.exchange.mockReset();
  mockAuth.requests.length = 0;
});

describe("K1 · browser sign-in on Keycloak", () => {
  it("asks for a fresh sign-in with PKCE and exchanges the code with its verifier", async () => {
    mockAuth.prompt.mockResolvedValue({
      type: "success",
      params: { code: "c1" },
    });
    mockAuth.exchange.mockResolvedValue({ accessToken: "at", idToken });
    const outcome = await signInWithBrowser(config);
    expect(outcome).toEqual({
      kind: "success",
      name: "Hamza Qureshi",
      accessToken: "at",
    });
    expect(mockAuth.requests[0]).toMatchObject({
      clientId: "cellscribe-field",
      redirectUri: "cellscribe-field://auth/callback",
      usePKCE: true,
      prompt: "login",
      extraParams: { max_age: "0" },
    });
    expect(mockAuth.exchange.mock.calls[0][0]).toMatchObject({
      code: "c1",
      extraParams: { code_verifier: "verifier-1" },
    });
  });

  it("maps a closed browser, a refusal, a failed exchange and no browser", async () => {
    mockAuth.prompt.mockResolvedValueOnce({ type: "dismiss" });
    expect(await signInWithBrowser(config)).toEqual({ kind: "cancel" });
    mockAuth.prompt.mockResolvedValueOnce({
      type: "error",
      params: { error: "access_denied" },
    });
    expect(await signInWithBrowser(config)).toEqual({
      kind: "error",
      code: "access_denied",
    });
    mockAuth.prompt.mockResolvedValueOnce({
      type: "success",
      params: { code: "c2" },
    });
    mockAuth.exchange.mockRejectedValueOnce({ code: "invalid_grant" });
    expect(await signInWithBrowser(config)).toEqual({
      kind: "error",
      code: "invalid_grant",
    });
    mockAuth.prompt.mockRejectedValueOnce(new Error("No browser"));
    expect(await signInWithBrowser(config)).toEqual({
      kind: "error",
      code: "no_browser",
    });
  });
});
// Tests for K1's live browser sign-in with expo-auth-session mocked: PKCE, prompt=login, max_age=0, the exchange and the outcomes.
