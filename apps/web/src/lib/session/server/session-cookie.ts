import type { NextRequest, NextResponse } from "next/server";

import { open, seal } from "./session-crypto";
import { parseRecord, type SessionRecord } from "./session-record";

const NAME = "cs_session";
const CHUNK = 3000;
const MAX_CHUNKS = 6;

export const SECURE = process.env.NODE_ENV === "production";

function options(maxAge: number, path = "/") {
  return {
    httpOnly: true,
    secure: SECURE,
    sameSite: "lax" as const,
    path,
    maxAge,
  };
}

export async function readRecord(
  request: NextRequest,
  secret: string,
): Promise<SessionRecord | null> {
  let sealed = "";
  for (let index = 0; index < MAX_CHUNKS; index += 1) {
    const part = request.cookies.get(`${NAME}_${index}`)?.value;
    if (part === undefined) break;
    sealed += part;
  }
  if (sealed === "") return null;
  const text = await open(secret, sealed);
  return text === null ? null : parseRecord(text);
}

export function clearRecord(response: NextResponse): void {
  for (let index = 0; index < MAX_CHUNKS; index += 1) {
    response.cookies.set(`${NAME}_${index}`, "", options(0));
  }
}

export async function writeRecord(
  response: NextResponse,
  secret: string,
  record: SessionRecord,
): Promise<void> {
  const sealed = await seal(secret, JSON.stringify(record));
  clearRecord(response);
  const maxAge = Math.max(1, Math.floor((record.limitAt - Date.now()) / 1000));
  for (let index = 0; index * CHUNK < sealed.length; index += 1) {
    const part = sealed.slice(index * CHUNK, (index + 1) * CHUNK);
    response.cookies.set(`${NAME}_${index}`, part, options(maxAge));
  }
}

export async function writeTrip(
  response: NextResponse,
  secret: string,
  trip: unknown,
): Promise<void> {
  const sealed = await seal(secret, JSON.stringify(trip));
  response.cookies.set("cs_oidc", sealed, options(600, "/auth"));
}

export async function readTrip(
  request: NextRequest,
  secret: string,
): Promise<unknown> {
  const sealed = request.cookies.get("cs_oidc")?.value;
  const text = sealed ? await open(secret, sealed) : null;
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

export function clearTrip(response: NextResponse): void {
  response.cookies.set("cs_oidc", "", options(0, "/auth"));
}
// The encrypted session cookie, in chunks under the browser limit, and the short sign-in trip cookie; HttpOnly and SameSite=Lax.
