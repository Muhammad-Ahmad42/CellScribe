const CODE_LENGTH = 8;

export function normaliseCode(typed: string): string {
  return typed
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0")
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, CODE_LENGTH);
}

export function groupCode(typed: string): string {
  const code = normaliseCode(typed);
  return code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}

export type CodeProblem = "empty" | "short";

export function codeProblem(typed: string): CodeProblem | null {
  const code = normaliseCode(typed);
  if (!code) return "empty";
  return code.length < CODE_LENGTH ? "short" : null;
}
// The one-time code: case, spaces and dashes ignored, I and L read as 1 and O as 0, regrouped as XXXX-XXXX (K1 §6).
