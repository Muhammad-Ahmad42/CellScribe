export interface ForwardableEmailMessage {
  readonly from: string;
  readonly to: string;
  readonly raw: ReadableStream<Uint8Array>;
  readonly rawSize: number;
  setReject(reason: string): void;
}

export interface EdgeEnv {
  HOSTED_DOMAIN: string;
  HOOK_URL: string;
  KEY_ID: string;
  AUTHSERV_ID: string;
  SIGNING_KEY: string;
}

export interface EdgeDeps {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  now: () => number;
}

export const MAX_MESSAGE_BYTES = 26_214_400;
// The few Workers types the mail edge needs, declared here instead of a platform package.
