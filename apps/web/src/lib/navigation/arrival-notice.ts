export const ARRIVAL_NOTICES = ["joined", "passwordSaved"] as const;

export type ArrivalNotice = (typeof ARRIVAL_NOTICES)[number];

export function arrivalNoticeOf(
  value: string | null | undefined,
): ArrivalNotice | null {
  return ARRIVAL_NOTICES.find((notice) => notice === value) ?? null;
}
// What the start page says once after a full load from A2 or A5: a fixed word in the address, never text.
