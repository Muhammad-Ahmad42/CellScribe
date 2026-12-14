const REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "content-length",
  "if-match",
  "if-none-match",
  "idempotency-key",
  "last-event-id",
];

const DROPPED_RESPONSE = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "content-encoding",
  "content-length",
  "set-cookie",
  "server",
  "x-powered-by",
]);

const OPEN_PREFIXES = ["v1/", "signed-files/"];

export function isForwardable(path: readonly string[]): boolean {
  const joined = path.join("/");
  if (path.some((part) => part === "" || part === "." || part === "..")) {
    return false;
  }
  return OPEN_PREFIXES.some((prefix) => `${joined}/`.startsWith(prefix));
}

export function upstreamUrl(
  apiUrl: string,
  path: readonly string[],
  search: string,
): string {
  const encoded = path.map((part) => encodeURIComponent(part)).join("/");
  return `${apiUrl}/${encoded}${search}`;
}

export function upstreamHeaders(source: Headers): Headers {
  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = source.get(name);
    if (value !== null) headers.set(name, value);
  }
  return headers;
}

export function downstreamHeaders(source: Headers): Headers {
  const headers = new Headers();
  source.forEach((value, name) => {
    if (!DROPPED_RESPONSE.has(name.toLowerCase())) headers.append(name, value);
  });
  if (source.get("content-type")?.startsWith("text/event-stream")) {
    headers.set("Cache-Control", "no-cache, no-transform");
    headers.set("X-Accel-Buffering", "no");
  }
  return headers;
}
// What the forwarder passes: the paths it serves, the request headers it carries to the API, and the response headers it hands back.
