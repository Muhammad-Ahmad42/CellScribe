import * as z from "@/lib/zod";

export const IDLE_MS = 30 * 60 * 1000;
export const LIMIT_MS = 12 * 60 * 60 * 1000;
export const REFRESH_MARGIN_MS = 20 * 1000;

const count = z.number().check(z.gte(0));

const recordSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessExpiresAt: count,
  idleAt: count,
  limitAt: count,
});

export type SessionRecord = z.infer<typeof recordSchema>;

const tokenSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: count,
});

export function parseRecord(text: string): SessionRecord | null {
  try {
    const parsed = recordSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function recordFromTokens(
  body: unknown,
  now: number,
  before: SessionRecord | null,
): SessionRecord | null {
  const parsed = tokenSchema.safeParse(body);
  if (!parsed.success) return null;
  return {
    accessToken: parsed.data.access_token,
    refreshToken: parsed.data.refresh_token,
    accessExpiresAt: now + parsed.data.expires_in * 1000,
    idleAt: before?.idleAt ?? now + IDLE_MS,
    limitAt: before?.limitAt ?? now + LIMIT_MS,
  };
}

export function isLive(record: SessionRecord, now: number): boolean {
  return now < record.idleAt && now < record.limitAt;
}

export function markActive(record: SessionRecord, now: number): SessionRecord {
  return { ...record, idleAt: Math.min(now + IDLE_MS, record.limitAt) };
}

export function endHeaders(record: SessionRecord): Record<string, string> {
  return {
    "Session-Expires-At": new Date(record.idleAt).toISOString(),
    "Session-Limit-At": new Date(record.limitAt).toISOString(),
  };
}
// The session record held in the cookie: tokens, the idle and longest-life clocks (30 minutes, 12 hours), and the headers that report them.
