import { hrefFor, START_PATH } from "./href";
import { isSafePath } from "./safe-path";

const LOOPS = [
  hrefFor("auth.signIn"),
  hrefFor("auth.sessionExpired"),
  hrefFor("auth.signInFailed"),
];

const LAST_CONTROL = 0x1f;
const DELETE = 0x7f;

function hasControl(value: string): boolean {
  return [...value].some((character) => {
    const code = character.codePointAt(0) ?? 0;
    return code <= LAST_CONTROL || code === DELETE;
  });
}

function pathOf(value: string): string {
  const path = value.split(/[?#]/)[0] ?? "";
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export function safeReturnTo(value: string | null | undefined): string {
  if (!value || !isSafePath(value)) return START_PATH;
  if (value.includes("//") || hasControl(value)) return START_PATH;
  return LOOPS.includes(pathOf(value)) ? START_PATH : value;
}
// The returnTo check of A1 and A6 (06b): a same-origin path with no //, backslash or control character, never a sign-in page; else /.
