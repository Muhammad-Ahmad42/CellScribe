const AUTH_PATHS = /^(?:[^/]*\/--\/)?\/?auth\/(?:callback|signed-out)\b/;

export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  try {
    const route = path.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
    if (!AUTH_PATHS.test(route)) return path;
    return initial ? "/sign-in" : null;
  } catch {
    return path;
  }
}
// Keeps Keycloak's redirect back to the app away from the router, so sign-in never shows "unmatched route"; auth-session reads it.
