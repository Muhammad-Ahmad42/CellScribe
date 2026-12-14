import type { EdgeDeps, EdgeEnv, ForwardableEmailMessage } from "../src/types.ts";

export const env: EdgeEnv = {
  HOSTED_DOMAIN: "mail.cellscribe.example",
  HOOK_URL: "https://api.example.invalid/v1/hooks/mail-routing",
  KEY_ID: "edge-2026-11",
  AUTHSERV_ID: "mx.routing.example",
  SIGNING_KEY: "test-key-not-a-real-secret-0123456789",
};

export interface FakeMessage extends ForwardableEmailMessage {
  rejected: string[];
}

export function fakeMessage(
  raw: string | Uint8Array,
  from = "billing@unknown-sender.example",
  to = "kpi-reports@mail.cellscribe.example",
  rawSize?: number,
): FakeMessage {
  const bytes = typeof raw === "string" ? new TextEncoder().encode(raw) : raw;
  const rejected: string[] = [];
  return {
    from,
    to,
    rawSize: rawSize ?? bytes.byteLength,
    raw: new Response(bytes as BodyInit).body as ReadableStream<Uint8Array>,
    setReject: (reason) => void rejected.push(reason),
    rejected,
  };
}

export interface Call {
  url: string;
  init: RequestInit;
}

export function fakeDeps(answer: number | Error, calls: Call[] = []): EdgeDeps {
  return {
    now: () => 1_794_971_520_000,
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (answer instanceof Error) throw answer;
      return new Response(null, { status: answer });
    },
  };
}
// Test doubles: a fake forwardable message, a fake fetch and a placeholder environment.
