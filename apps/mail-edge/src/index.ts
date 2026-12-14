import { platformAuthResults } from "./auth-results.ts";
import { percentEncode } from "./encode.ts";
import { sign } from "./sign.ts";
import type { EdgeDeps, EdgeEnv, ForwardableEmailMessage } from "./types.ts";
import { MAX_MESSAGE_BYTES } from "./types.ts";

const defaultDeps: EdgeDeps = {
  fetch: (url, init) => fetch(url, init),
  now: () => Date.now(),
};

async function readRaw(message: ForwardableEmailMessage): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(message.raw).arrayBuffer());
}

function domainOf(address: string): string {
  return address.slice(address.lastIndexOf("@") + 1).toLowerCase();
}

async function forward(
  message: ForwardableEmailMessage,
  env: EdgeEnv,
  deps: EdgeDeps,
  raw: Uint8Array<ArrayBuffer>,
): Promise<Response> {
  const values = {
    timestamp: String(Math.floor(deps.now() / 1000)).padStart(10, "0"),
    keyId: env.KEY_ID,
    envelopeFrom: percentEncode(message.from),
    envelopeTo: percentEncode(message.to),
    authResults: percentEncode(platformAuthResults(raw, env.AUTHSERV_ID)),
  };
  const signature = await sign(env.SIGNING_KEY, values, raw);
  return deps.fetch(env.HOOK_URL, {
    method: "POST",
    headers: {
      "Content-Type": "message/rfc822",
      "CellScribe-Timestamp": values.timestamp,
      "CellScribe-Key-Id": values.keyId,
      "CellScribe-Envelope-From": values.envelopeFrom,
      "CellScribe-Envelope-To": values.envelopeTo,
      "CellScribe-Auth-Results": values.authResults,
      "CellScribe-Signature": signature,
    },
    body: raw,
  });
}

export async function handleEmail(
  message: ForwardableEmailMessage,
  env: EdgeEnv,
  deps: EdgeDeps = defaultDeps,
): Promise<void> {
  if (domainOf(message.to) !== env.HOSTED_DOMAIN.toLowerCase()) {
    message.setReject("Recipient not accepted");
    return;
  }
  if (message.rawSize > MAX_MESSAGE_BYTES) {
    message.setReject("Message too large");
    return;
  }
  const raw = await readRaw(message);
  if (raw.byteLength > MAX_MESSAGE_BYTES) {
    message.setReject("Message too large");
    return;
  }
  const response = await forward(message, env, deps, raw);
  if (response.ok) return;
  if (response.status === 401) return message.setReject("Message not accepted");
  if (response.status === 413) return message.setReject("Message too large");
  throw new Error(`Mail hook answered ${response.status}`);
}

export default {
  async email(message: ForwardableEmailMessage, env: EdgeEnv): Promise<void> {
    await handleEmail(message, env);
  },
};
// The Email Worker: checks the recipient and size, signs the raw message and posts it to the API's hook.
