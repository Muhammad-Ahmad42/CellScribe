import { describe, expect, it } from "vitest";

import { downstreamHeaders, isForwardable, upstreamUrl } from "./forward";
import { authorizeUrl, newTrip, safeReturn } from "./oidc";
import { readSessionConfig } from "./session-config";
import { challengeOf, open, seal } from "./session-crypto";
import {
  IDLE_MS,
  isLive,
  markActive,
  recordFromTokens,
} from "./session-record";

const SECRET = "a-development-secret-of-32-chars!!";

const environment = {
  CELLSCRIBE_API_URL: "http://127.0.0.1:8000/",
  CELLSCRIBE_OIDC_ISSUER: "http://localhost:8180/realms/cellscribe",
  CELLSCRIBE_OIDC_CLIENT_SECRET: "client-secret",
  CELLSCRIBE_SESSION_SECRET: SECRET,
  CELLSCRIBE_PUBLIC_URL: "http://localhost:3100",
};

describe("the live session's server parts (06 §5, ADR 0005)", () => {
  it("seals and opens text, and refuses a wrong key or a changed seal", async () => {
    const sealed = await seal(SECRET, "tokens");
    expect(await open(SECRET, sealed)).toBe("tokens");
    expect(await open(`${SECRET}x`, sealed)).toBeNull();
    expect(await open(SECRET, `${sealed.slice(0, -2)}AA`)).toBeNull();
  });

  it("reads the settings, or none when one is missing or short", () => {
    expect(readSessionConfig(environment)?.apiUrl).toBe(
      "http://127.0.0.1:8000",
    );
    expect(readSessionConfig(environment)?.clientId).toBe("cellscribe-web");
    expect(
      readSessionConfig({ ...environment, CELLSCRIBE_SESSION_SECRET: "short" }),
    ).toBeNull();
    expect(readSessionConfig({})).toBeNull();
  });

  it("builds a PKCE sign-in address for the pinned client", async () => {
    const config = readSessionConfig(environment);
    if (!config) throw new Error("no settings");
    const trip = newTrip("/w/1");
    const url = new URL(await authorizeUrl(config, trip, "a@example.com"));
    expect(url.pathname).toBe(
      "/realms/cellscribe/protocol/openid-connect/auth",
    );
    expect(url.searchParams.get("code_challenge")).toBe(
      await challengeOf(trip.verifier),
    );
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3100/auth/callback",
    );
    expect(url.searchParams.get("login_hint")).toBe("a@example.com");
  });

  it("keeps the return address on this site", () => {
    expect(safeReturn("/w/1?x=1")).toBe("/w/1?x=1");
    expect(safeReturn("//evil.example")).toBe("/");
    expect(safeReturn("https://evil.example")).toBe("/");
    expect(safeReturn(null)).toBe("/");
  });

  it("runs the two clocks: activity moves idle only, never past the limit", () => {
    const now = 1_000_000;
    const record = recordFromTokens(
      { access_token: "a", refresh_token: "r", expires_in: 300 },
      now,
      null,
    );
    if (!record) throw new Error("no record");
    expect(isLive(record, now + IDLE_MS - 1)).toBe(true);
    expect(isLive(record, now + IDLE_MS)).toBe(false);
    expect(markActive(record, now + 60_000).idleAt).toBe(
      now + 60_000 + IDLE_MS,
    );
    const kept = recordFromTokens(
      { access_token: "b", refresh_token: "s", expires_in: 300 },
      now + 5_000,
      record,
    );
    expect(kept?.idleAt).toBe(record.idleAt);
    expect(kept?.limitAt).toBe(record.limitAt);
  });

  it("forwards only v1 and signed links, never a dotted path", () => {
    expect(isForwardable(["v1", "me"])).toBe(true);
    expect(isForwardable(["signed-files", "x"])).toBe(true);
    expect(isForwardable(["docs"])).toBe(false);
    expect(isForwardable(["v1", "..", "docs"])).toBe(false);
    expect(upstreamUrl("http://api", ["v1", "me"], "?a=1")).toBe(
      "http://api/v1/me?a=1",
    );
  });

  it("drops hop and cookie headers from the answer, keeps the problem type", () => {
    const out = downstreamHeaders(
      new Headers({
        "content-type": "application/problem+json",
        "set-cookie": "a=b",
        "content-encoding": "gzip",
        etag: '"7"',
      }),
    );
    expect(out.get("set-cookie")).toBeNull();
    expect(out.get("content-encoding")).toBeNull();
    expect(out.get("content-type")).toBe("application/problem+json");
    expect(out.get("etag")).toBe('"7"');
  });
});
// Unit tests of the live session's server parts: sealing, settings, the PKCE address, the clocks and what the forwarder passes.
