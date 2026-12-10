const ATTEMPT_DIGITS = "bcdef";

export function attemptRunId(emailId: string, attempt: number): string {
  const digit = ATTEMPT_DIGITS[Math.min(attempt, 5) - 1] ?? "b";
  return `019${digit}${emailId.slice(4)}`;
}

export function emailOfRun(runId: string): string | null {
  return /^019[b-f][0-9a-f-]{32}$/.test(runId) ? `019a${runId.slice(4)}` : null;
}

export function attemptOfRun(runId: string): number {
  return ATTEMPT_DIGITS.indexOf(runId.charAt(3)) + 1;
}
// Mock only: an attempt's run ID made from its email's ID (the 4th digit names the attempt), and the email and attempt read back from it.
