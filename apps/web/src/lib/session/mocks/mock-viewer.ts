const VIEWER_COOKIE = "cellscribe-mock-viewer";

export function readMockViewer(): string | null {
  const found = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${VIEWER_COOKIE}=`));
  const value = found?.slice(VIEWER_COOKIE.length + 1);
  return value ? decodeURIComponent(value) : null;
}

export function setMockViewer(email: string | null) {
  const value = email ? encodeURIComponent(email) : "";
  const age = email ? "" : "; Max-Age=0";
  document.cookie = `${VIEWER_COOKIE}=${value}; Path=/; SameSite=Lax${age}`;
}
// Mock only: the address A2 takes as signed in, in a session cookie that signing out clears.
