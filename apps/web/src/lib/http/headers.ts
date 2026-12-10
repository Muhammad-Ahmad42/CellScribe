import { AxiosHeaders, type AxiosResponse } from "axios";

import type { WriteOptions } from "@/lib/store/write";

export function writeHeaders(options: WriteOptions): Record<string, string> {
  const headers: Record<string, string> = {
    "Idempotency-Key": options.idempotencyKey,
  };
  if (options.ifMatch) headers["If-Match"] = options.ifMatch;
  return headers;
}

export function headerOf(headers: unknown, name: string): unknown {
  if (headers instanceof AxiosHeaders) return headers.get(name);
  if (typeof headers !== "object" || headers === null) return undefined;
  const wanted = name.toLowerCase();
  const found = Object.entries(headers).find(
    ([key]) => key.toLowerCase() === wanted,
  );
  return found?.[1];
}

export function versionOf(response: Pick<AxiosResponse, "headers">) {
  const etag = headerOf(response.headers, "etag");
  return typeof etag === "string" && etag ? etag : null;
}
// The headers a write sends, Idempotency-Key and If-Match, a header read in any case, and the ETag as the version a store holds.
